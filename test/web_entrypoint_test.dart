import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:savemed/core/api/api_client.dart';

void main() {
  test('iOS release plist does not override App Transport Security', () {
    final plist = File('ios/Runner/Info.plist').readAsStringSync();

    expect(plist, isNot(contains('<key>NSAppTransportSecurity</key>')));
  });

  test('display and request version matches the packaged version', () {
    final pubspec = File('pubspec.yaml').readAsStringSync();
    final version = RegExp(
      r'^version:\s*(\S+)',
      multiLine: true,
    ).firstMatch(pubspec)?.group(1);

    expect(version, ApiClient.appVersion);
  });

  test('web entrypoint keeps a responsive viewport and browser zoom', () {
    final html = File('web/index.html').readAsStringSync();

    expect(
      html,
      contains(
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
      ),
    );
    expect(html, isNot(contains('user-scalable=no')));
  });

  test(
    'Hostinger headers harden the web app without blocking same-origin use',
    () {
      final htaccess = File('web/.htaccess').readAsStringSync();

      expect(
        htaccess,
        contains('Header always set X-Content-Type-Options "nosniff"'),
      );
      expect(
        htaccess,
        contains('Header always set X-Frame-Options "SAMEORIGIN"'),
      );
      expect(
        htaccess,
        contains(
          'Header always set Referrer-Policy "strict-origin-when-cross-origin"',
        ),
      );
      expect(htaccess, contains('AddType application/wasm .wasm'));
      expect(htaccess, contains('Cache-Control "no-store, no-cache'));
      expect(htaccess, contains(r'^main\.[a-f0-9]{64}\.dart\.js$'));
      expect(
        htaccess,
        contains('Cache-Control "public, max-age=31536000, immutable"'),
      );
      expect(htaccess, contains('Header onsuccess unset Cache-Control'));
      expect(htaccess, contains('Header always unset Cache-Control'));
    },
  );
}
