import Flutter
import StoreKit
import UIKit

@MainActor
final class MasarsaPlusStore {
  private static let productIDs = [
    "online.masarsa.app.plus.monthly",
    "online.masarsa.app.plus.annual",
  ]

  private let channel: FlutterMethodChannel
  private var updatesTask: Task<Void, Never>?
  private var notifiedProductID: String?
  private var isPresentingStore = false

  init(messenger: FlutterBinaryMessenger) {
    channel = FlutterMethodChannel(
      name: "online.masarsa.app/plus",
      binaryMessenger: messenger
    )
    channel.setMethodCallHandler { [weak self] call, result in
      Task { @MainActor in
        guard let self else {
          result(FlutterError(code: "status_failed", message: nil, details: nil))
          return
        }
        await self.handle(call, result: result)
      }
    }
    updatesTask = Task { [weak self] in
      for await verification in StoreKit.Transaction.updates {
        guard let self else { break }
        guard case .verified(let transaction) = verification,
          Self.isPlusTransaction(transaction)
        else {
          continue
        }
        self.notifyEntitlement(await self.activeProductID())
        await transaction.finish()
      }
    }
  }

  deinit {
    updatesTask?.cancel()
  }

  private func handle(_ call: FlutterMethodCall, result: @escaping FlutterResult) async {
    if call.method == "status" {
      result(await status())
      return
    }
    guard ["purchase", "restore", "manage"].contains(call.method) else {
      result(FlutterMethodNotImplemented)
      return
    }
    guard !isPresentingStore else {
      result(error("busy"))
      return
    }
    isPresentingStore = true
    defer { isPresentingStore = false }

    switch call.method {
    case "purchase":
      guard let productID = call.arguments as? String, Self.productIDs.contains(productID) else {
        result(error("invalid_product"))
        return
      }
      await purchase(productID, result: result)
    case "restore":
      await restore(result: result)
    default:
      await manage(result: result)
    }
  }

  private func status() async -> [String: Any] {
    async let catalog = try? Product.products(for: Self.productIDs)
    let activeID = await activeProductID()
    notifyEntitlement(activeID)
    let products = await catalog ?? []
    let rows = Self.productIDs.compactMap { id -> [String: String]? in
      guard let product = products.first(where: { $0.id == id && $0.type == .autoRenewable }) else {
        return nil
      }
      return ["id": product.id, "price": product.displayPrice]
    }
    var payload = entitlement(activeID)
    payload["products"] = rows
    if rows.count != Self.productIDs.count {
      payload["catalogError"] = "product_unavailable"
    }
    return payload
  }

  private func purchase(_ productID: String, result: @escaping FlutterResult) async {
    do {
      guard let product = try await Product.products(for: [productID]).first,
        product.id == productID, product.type == .autoRenewable
      else {
        result(outcome("unavailable", activeID: await activeProductID()))
        return
      }

      let purchaseResult: Product.PurchaseResult
      if #available(iOS 17.0, *), let scene = activeWindowScene {
        purchaseResult = try await product.purchase(confirmIn: scene)
      } else {
        purchaseResult = try await product.purchase()
      }
      switch purchaseResult {
      case .success(let verification):
        guard case .verified(let transaction) = verification,
          Self.isPlusTransaction(transaction), transaction.productID == productID
        else {
          result(error("purchase_failed"))
          return
        }
        let activeID = await activeProductID()
        result(outcome("purchased", activeID: activeID))
        notifyEntitlement(activeID)
        await transaction.finish()
      case .pending:
        result(outcome("pending", activeID: await activeProductID()))
      case .userCancelled:
        result(outcome("cancelled", activeID: await activeProductID()))
      @unknown default:
        result(error("purchase_failed"))
      }
    } catch StoreKitError.userCancelled {
      result(outcome("cancelled", activeID: await activeProductID()))
    } catch {
      result(self.error("purchase_failed"))
    }
  }

  private func restore(result: FlutterResult) async {
    do {
      try await AppStore.sync()
      let activeID = await activeProductID()
      result(outcome(activeID == nil ? "inactive" : "restored", activeID: activeID))
      notifyEntitlement(activeID)
    } catch StoreKitError.userCancelled {
      result(outcome("cancelled", activeID: await activeProductID()))
    } catch {
      result(self.error("restore_failed"))
    }
  }

  private func manage(result: FlutterResult) async {
    guard let scene = activeWindowScene else {
      result(error("manage_failed"))
      return
    }
    do {
      try await AppStore.showManageSubscriptions(in: scene)
      let activeID = await activeProductID()
      result(outcome("managed", activeID: activeID))
      notifyEntitlement(activeID)
    } catch {
      result(self.error("manage_failed"))
    }
  }

  private var activeWindowScene: UIWindowScene? {
    UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .first { $0.activationState == .foregroundActive && $0.windows.contains(where: \.isKeyWindow) }
  }

  private static func isPlusTransaction(_ transaction: StoreKit.Transaction) -> Bool {
    transaction.productType == .autoRenewable && productIDs.contains(transaction.productID)
  }

  private func activeProductID() async -> String? {
    var mostRecent: StoreKit.Transaction?
    // This StoreKit sequence includes a subscription's grace period and excludes expired rights.
    for await verification in StoreKit.Transaction.currentEntitlements {
      guard case .verified(let transaction) = verification, Self.isPlusTransaction(transaction),
        transaction.revocationDate == nil, !transaction.isUpgraded
      else {
        continue
      }
      if let mostRecent, mostRecent.purchaseDate >= transaction.purchaseDate { continue }
      mostRecent = transaction
    }
    return mostRecent?.productID
  }

  private func entitlement(_ activeID: String?) -> [String: Any] {
    var payload: [String: Any] = ["active": activeID != nil]
    if let activeID { payload["activeProductId"] = activeID }
    return payload
  }

  private func outcome(_ outcome: String, activeID: String?) -> [String: Any] {
    var payload = entitlement(activeID)
    payload["outcome"] = outcome
    return payload
  }

  private func notifyEntitlement(_ activeID: String?) {
    guard notifiedProductID != activeID else { return }
    notifiedProductID = activeID
    channel.invokeMethod("entitlementsChanged", arguments: entitlement(activeID))
  }

  private func error(_ code: String) -> FlutterError {
    FlutterError(code: code, message: nil, details: nil)
  }
}
