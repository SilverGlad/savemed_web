import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:savemed/core/api/api_client.dart';
import 'package:savemed/core/storage/token_storage.dart';

import '../../support/in_memory_token_vault.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'API requests use the build endpoint or the production default',
    () async {
      const configured = String.fromEnvironment('SAVEMED_API_BASE_URL');
      final expected = configured.isEmpty
          ? 'https://api-savemed-146487220267.southamerica-east1.run.app/api'
          : configured;
      SharedPreferences.setMockInitialValues({});
      TokenStorage.resetForTesting();
      TokenStorage.setVaultForTesting(InMemoryTokenVault());
      addTearDown(TokenStorage.resetForTesting);
      addTearDown(() => ApiClient.setClientForTesting(null));
      ApiClient.setClientForTesting(
        MockClient((request) async {
          expect(request.url, Uri.parse('$expected/categories'));
          return http.Response('[]', 200);
        }),
      );
      expect((await ApiClient.get('/categories')).statusCode, 200);
    },
  );
}
