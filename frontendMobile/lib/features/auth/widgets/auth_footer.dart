import 'package:flutter/material.dart';

import '../../../core/constants/design_tokens.dart';
import '../screens/legal_document_screen.dart';

class AuthFooter extends StatelessWidget {
  const AuthFooter({super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
      child: Wrap(
        alignment: WrapAlignment.center,
        spacing: 12,
        runSpacing: 4,
        children: [
          TextButton(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) =>
                    const LegalDocumentScreen(type: LegalDocumentType.terms),
              ),
            ),
            child: Text(
              'Ketentuan Layanan',
              style: DS.button.copyWith(
                color: DS.primary,
                decoration: TextDecoration.underline,
              ),
            ),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) =>
                    const LegalDocumentScreen(type: LegalDocumentType.privacy),
              ),
            ),
            child: Text(
              'Kebijakan Privasi',
              style: DS.button.copyWith(
                color: DS.primary,
                decoration: TextDecoration.underline,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
