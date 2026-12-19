import Flutter
import Foundation
import SwiftUI
import Translation
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  private var meetingTranslation: UIViewController?
  private var meetingRequestID: UUID?
  private var meetingResult: FlutterResult?
  private var plusStore: MasarsaPlusStore?

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    plusStore = MasarsaPlusStore(messenger: engineBridge.applicationRegistrar.messenger())
    let channel = FlutterMethodChannel(
      name: "online.masarsa.app/meeting-prep",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    channel.setMethodCallHandler { [weak self] call, result in
      guard call.method == "translateNotes" else {
        result(FlutterMethodNotImplemented)
        return
      }
      guard let self else {
        result(meetingError("translation_failed"))
        return
      }
      self.translateMeetingNotes(call.arguments, result: result)
    }
  }

  private func translateMeetingNotes(_ arguments: Any?, result: @escaping FlutterResult) {
    guard #available(iOS 18.0, *) else {
      result(meetingError("unsupported"))
      return
    }
    guard let input = arguments as? [String], input.count == 3 else {
      result(meetingError("translation_failed"))
      return
    }

    let notes = input.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
    let arabicIndices = notes.indices.filter {
      notes[$0].range(of: #"\p{Script=Arabic}"#, options: .regularExpression) != nil
    }
    guard !arabicIndices.isEmpty, notes.allSatisfy({ !$0.isEmpty && $0.utf16.count <= 240 }) else {
      result(meetingError("translation_failed"))
      return
    }

    let root = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .filter { $0.activationState == .foregroundActive }
      .compactMap { $0.windows.first(where: \.isKeyWindow)?.rootViewController }
      .first
    guard meetingTranslation == nil, let root, root.viewIfLoaded?.window != nil,
      root.presentedViewController == nil
    else {
      result(meetingError("busy"))
      return
    }

    let requestID = UUID()
    let sheet = UIHostingController(rootView: MeetingTranslationSheet(
      notes: notes,
      arabicIndices: arabicIndices,
      complete: { [weak self] value in
        self?.completeMeetingTranslation(requestID, value: value)
      }
    ))
    sheet.modalPresentationStyle = .formSheet
    sheet.isModalInPresentation = true
    meetingRequestID = requestID
    meetingResult = result
    meetingTranslation = sheet
    root.view.endEditing(true)
    root.present(sheet, animated: true)
  }

  private func completeMeetingTranslation(_ requestID: UUID, value: Any) {
    guard requestID == meetingRequestID,
      let result = meetingResult,
      let sheet = meetingTranslation
    else {
      return
    }
    meetingResult = nil
    sheet.dismiss(animated: true) { [weak self] in
      self?.meetingTranslation = nil
      self?.meetingRequestID = nil
      result(value)
    }
  }
}

private func meetingError(_ code: String) -> FlutterError {
  FlutterError(code: code, message: nil, details: nil)
}

@available(iOS 18.0, *)
private struct MeetingTranslationSheet: View {
  let notes: [String]
  let arabicIndices: [Int]
  let complete: @MainActor (Any) -> Void

  private let arabic = Locale.Language(identifier: "ar")
  private let english = Locale.Language(identifier: "en")

  var body: some View {
    VStack(spacing: 18) {
      ProgressView("جارٍ تجهيز مسودة اجتماعك…")
      Text("قد يطلب الآيفون تنزيل العربية والإنجليزية أول مرة.")
        .foregroundStyle(.secondary)
        .multilineTextAlignment(.center)
      Button("إلغاء") {
        complete(meetingError("cancelled"))
      }
      .buttonStyle(.bordered)
    }
    .padding(28)
    .environment(\.layoutDirection, .rightToLeft)
    .translationTask(TranslationSession.Configuration(source: arabic, target: english)) { session in
      await translate(using: session)
    }
  }

  @MainActor
  private func translate(using session: TranslationSession) async {
    let availability = await LanguageAvailability().status(from: arabic, to: english)
    guard !Task.isCancelled else {
      complete(meetingError("cancelled"))
      return
    }
    guard availability != .unsupported else {
      complete(meetingError("unsupported"))
      return
    }

    let requests = arabicIndices.map { TranslationSession.Request(sourceText: notes[$0]) }
    do {
      let responses = try await session.translations(from: requests)
      try Task.checkCancellation()
      let translated = responses.map { $0.targetText.trimmingCharacters(in: .whitespacesAndNewlines) }
      guard translated.count == arabicIndices.count, translated.allSatisfy({ !$0.isEmpty }) else {
        complete(meetingError("translation_failed"))
        return
      }

      var englishNotes = notes
      for (index, text) in zip(arabicIndices, translated) {
        englishNotes[index] = text
      }
      complete(englishNotes)
    } catch let error as CocoaError where error.code == .userCancelled {
      complete(meetingError("cancelled"))
    } catch is CancellationError {
      complete(meetingError("cancelled"))
    } catch TranslationError.unsupportedSourceLanguage,
            TranslationError.unsupportedTargetLanguage,
            TranslationError.unsupportedLanguagePairing {
      complete(meetingError("unsupported"))
    } catch {
      complete(meetingError("translation_failed"))
    }
  }
}
