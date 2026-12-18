import 'package:flutter/material.dart';

import '../constants/design_tokens.dart';

class AppLoadingIndicator extends StatelessWidget {
  const AppLoadingIndicator({super.key, this.message, this.size = 32});

  final String? message;
  final double size;

  @override
  Widget build(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox.square(
          dimension: size,
          child: const CircularProgressIndicator(
            strokeWidth: 3,
            color: DS.primary,
          ),
        ),
        if (message != null) ...[
          const SizedBox(height: 12),
          Text(
            message!,
            textAlign: TextAlign.center,
            style: DS.caption.copyWith(color: DS.textSecondary),
          ),
        ],
      ],
    ),
  );
}
