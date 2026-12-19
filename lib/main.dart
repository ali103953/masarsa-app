import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const EnglishWorkApp());
}

class EnglishWorkApp extends StatelessWidget {
  const EnglishWorkApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'MASARSA',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF111827),
          brightness: Brightness.light,
        ),
        scaffoldBackgroundColor: const Color(0xFFFAF8F1),
        useMaterial3: true,
      ),
      builder: (context, child) {
        return Directionality(
          textDirection: TextDirection.rtl,
          child: child ?? const SizedBox.shrink(),
        );
      },
      home: const EnglishWorkWebView(),
    );
  }
}

class EnglishWorkWebView extends StatefulWidget {
  const EnglishWorkWebView({super.key});

  @override
  State<EnglishWorkWebView> createState() => _EnglishWorkWebViewState();
}

class _EnglishWorkWebViewState extends State<EnglishWorkWebView>
    with WidgetsBindingObserver {
  static const _entryAsset = 'assets/release-web/index.html';
  static const _meetingPrep = MethodChannel('online.masarsa.app/meeting-prep');
  static const _plus = MethodChannel('online.masarsa.app/plus');
  static const _plusProducts = {
    'online.masarsa.app.plus.monthly',
    'online.masarsa.app.plus.annual',
  };

  late final WebViewController _controller;
  var _isLoading = true;
  var _hasError = false;
  var _progress = 0;

  @override
  void initState() {
    super.initState();

    late final PlatformWebViewControllerCreationParams params;
    if (WebViewPlatform.instance is WebKitWebViewPlatform) {
      params = WebKitWebViewControllerCreationParams(
        allowsInlineMediaPlayback: true,
        mediaTypesRequiringUserAction: const <PlaybackMediaTypes>{},
      );
    } else {
      params = const PlatformWebViewControllerCreationParams();
    }

    _controller = WebViewController.fromPlatformCreationParams(params)
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFFAF8F1))
      ..enableZoom(false)
      ..addJavaScriptChannel('MasarsaPlus', onMessageReceived: _handlePlus)
      ..addJavaScriptChannel(
        'MasarsaMeetingPrep',
        onMessageReceived: _translateMeeting,
      )
      ..addJavaScriptChannel(
        'MasarsaClipboard',
        onMessageReceived: (message) async {
          await Clipboard.setData(ClipboardData(text: message.message));
          if (!mounted) return;
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('تم النسخ.')),
          );
        },
      )
      ..setNavigationDelegate(
        NavigationDelegate(
          onProgress: (progress) {
            if (mounted) {
              setState(() => _progress = progress);
            }
          },
          onPageStarted: (_) {
            if (mounted) {
              setState(() {
                _isLoading = true;
                _hasError = false;
                _progress = 0;
              });
            }
          },
          onPageFinished: (_) {
            if (mounted) {
              setState(() {
                _isLoading = false;
                _progress = 100;
              });
            }
          },
          onWebResourceError: (error) {
            if (mounted && error.isForMainFrame == true) {
              setState(() {
                _isLoading = false;
                _hasError = true;
              });
            }
          },
          onNavigationRequest: (request) {
            final uri = Uri.tryParse(request.url);
            final isAppPage = uri != null &&
                uri.scheme == 'file' &&
                uri.host.isEmpty &&
                uri.path.endsWith('/flutter_assets/$_entryAsset');
            return isAppPage
                ? NavigationDecision.navigate
                : NavigationDecision.prevent;
          },
        ),
      );
    WidgetsBinding.instance.addObserver(this);
    _plus.setMethodCallHandler(_handlePlusEvent);
    _loadTraining();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _plus.setMethodCallHandler(null);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _sendToPage('masarsaPlusRefresh');
    }
  }

  Future<void> _sendToPage(String callback, [Object? argument]) async {
    if (!mounted) return;
    try {
      await _controller.runJavaScript(
        'window.$callback?.(${jsonEncode(argument)})',
      );
    } catch (_) {
      // The bundled page can reload while a native sheet is in progress.
    }
  }

  Future<void> _handlePlusEvent(MethodCall call) async {
    final args = call.arguments;
    if (call.method == 'entitlementsChanged' &&
        args is Map &&
        args['active'] is bool) {
      await _sendToPage('masarsaPlusEntitlementChanged', {
        'active': args['active'],
      });
    }
  }

  Future<void> _handlePlus(JavaScriptMessage message) async {
    if (message.message.length > 1024) return;
    final Object? payload;
    try {
      payload = jsonDecode(message.message);
    } on FormatException {
      return;
    }
    if (payload is! Map<String, dynamic>) return;
    final id = payload['id'];
    final method = payload['method'];
    final productId = payload['productId'];
    if (id is! int || id < 1 || method is! String) return;

    final response = <String, Object>{'id': id};
    if (!const {'status', 'purchase', 'restore', 'manage'}.contains(method) ||
        (method == 'purchase' && !_plusProducts.contains(productId))) {
      response['error'] = 'invalid_product';
    } else {
      try {
        final result = await _plus.invokeMapMethod<String, dynamic>(
          method,
          method == 'purchase' ? productId : null,
        );
        if (result == null) {
          response['error'] = 'status_failed';
        } else {
          response['result'] = result;
        }
      } on PlatformException catch (error) {
        response['error'] = error.code;
      } on MissingPluginException {
        response['error'] = 'unavailable';
      } catch (_) {
        response['error'] = 'status_failed';
      }
    }
    await _sendToPage('masarsaPlusResult', response);
  }

  Future<void> _translateMeeting(JavaScriptMessage message) async {
    if (message.message.length > 4096) return;
    final Object? payload;
    try {
      payload = jsonDecode(message.message);
    } on FormatException {
      return;
    }
    if (payload is! Map<String, dynamic>) return;
    final id = payload['id'];
    final notes = payload['notes'];
    if (id is! int || id < 1) return;

    final response = <String, Object>{'id': id};
    if (notes is! List ||
        notes.length != 3 ||
        notes.any(
          (note) => note is! String || note.trim().isEmpty || note.length > 240,
        )) {
      response['error'] = 'translation_failed';
    } else {
      try {
        final translated = await _meetingPrep.invokeListMethod<String>(
          'translateNotes',
          notes.cast<String>(),
        );
        if (translated == null || translated.length != notes.length) {
          response['error'] = 'translation_failed';
        } else {
          response['translated'] = translated;
        }
      } on PlatformException catch (error) {
        response['error'] = error.code;
      } on MissingPluginException {
        response['error'] = 'unsupported';
      } catch (_) {
        response['error'] = 'translation_failed';
      }
    }
    if (!mounted) return;
    try {
      await _controller.runJavaScript(
        'window.masarsaMeetingPrepResult?.(${jsonEncode(response)})',
      );
    } catch (_) {
      // The training page may have reloaded while translation was in progress.
    }
  }

  Future<void> _loadTraining() async {
    try {
      await _controller.loadFlutterAsset(_entryAsset);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _hasError = true;
      });
    }
  }

  Future<bool> _handleBackNavigation() async {
    if (await _controller.canGoBack()) {
      await _controller.goBack();
      return false;
    }
    return true;
  }

  Future<void> _reload() async {
    setState(() {
      _isLoading = true;
      _hasError = false;
      _progress = 0;
    });
    await _loadTraining();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) {
          return;
        }
        final navigator = Navigator.of(context);
        if (await _handleBackNavigation()) {
          navigator.maybePop();
        }
      },
      child: Scaffold(
        body: SafeArea(
          child: Stack(
            children: [
              WebViewWidget(controller: _controller),
              if (_isLoading && !_hasError) _LoadingOverlay(progress: _progress),
              if (_hasError) _ErrorOverlay(onRetry: _reload),
            ],
          ),
        ),
      ),
    );
  }
}

class _LoadingOverlay extends StatelessWidget {
  const _LoadingOverlay({required this.progress});

  final int progress;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFFFAF8F1),
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 76,
                height: 76,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topRight,
                    end: Alignment.bottomLeft,
                    colors: [
                      Color(0xFF111827),
                      Color(0xFF183B4A),
                      Color(0xFFEAD79C),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                alignment: Alignment.center,
                child: const Icon(
                  Icons.record_voice_over_rounded,
                  color: Colors.white,
                  size: 38,
                ),
              ),
              const SizedBox(height: 20),
              const Text(
                'MASARSA',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Color(0xFF111827),
                  fontSize: 26,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'تدريب إنجليزي عملي للعمل والاجتماعات',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Color(0xFF475569),
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 24),
              LinearProgressIndicator(
                value: progress > 0 ? progress / 100 : null,
                minHeight: 5,
                borderRadius: BorderRadius.circular(99),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ErrorOverlay extends StatelessWidget {
  const _ErrorOverlay({required this.onRetry});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFFFAF8F1),
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 72,
                  height: 72,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF3E8BE),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(
                    Icons.error_outline_rounded,
                    color: Color(0xFF111827),
                    size: 38,
                  ),
                ),
                const SizedBox(height: 18),
                const Text(
                  'تعذر فتح التدريب',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Color(0xFF111827),
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  'حاول إعادة فتح التدريب.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Color(0xFF475569),
                    fontSize: 15,
                    height: 1.5,
                  ),
                ),
                const SizedBox(height: 24),
                FilledButton.icon(
                  onPressed: onRetry,
                  icon: const Icon(Icons.refresh_rounded),
                  label: const Text('إعادة المحاولة'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
