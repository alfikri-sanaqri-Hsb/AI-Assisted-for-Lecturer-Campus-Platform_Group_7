import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../app/app_nav.dart';
import '../../../core/widgets/app_greeting_header.dart';
import '../../profile/providers/current_user_provider.dart';
import '../../profile/widgets/profile_popup.dart';
import '../../profile/screens/settings_screen.dart';

/// Header Home. Tampilannya dipakai bersama halaman lain lewat
/// AppGreetingHeader; ketuk avatar membuka popup profil.
class GreetingHeader extends StatelessWidget {
  const GreetingHeader({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<CurrentUserProvider>();
    return AppGreetingHeader(
      name: user.displayName,
      subtitle: user.displayUniversity,
      points: user.totalPoints.toString(),
      streak: user.streakDays,
      premiumMonths: user.premiumMonths,
      premiumColor: user.premiumColor,
      avatar: user.avatarBytes != null
          ? MemoryImage(user.avatarBytes!)
          : user.profilePictureUrl != null && user.profilePictureUrl!.isNotEmpty
          ? NetworkImage(user.profilePictureUrl!)
          : null,
      onAvatarTap: () => showProfilePopup(context),
      onUpgradeTap: () => AppNav.membership(context),
      onSettingsTap: () =>
          Navigator.of(context)
              .push(MaterialPageRoute(builder: (_) => const SettingsScreen())),
    );
  }
}
