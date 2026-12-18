import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

class AppGreetingHeader extends StatelessWidget {
  const AppGreetingHeader({
    super.key,
    required this.name,
    required this.subtitle,
    required this.points,
    required this.streak,
    this.premiumMonths = 0,
    this.premiumColor = Colors.white70,
    this.avatar,
    this.onAvatarTap,
    this.onUpgradeTap,
    this.onSettingsTap,
  });

  final String name;
  final String subtitle;
  final String points; // contoh: "9.230"
  final int streak;
  final int premiumMonths;
  final Color premiumColor; // contoh: 12
  final ImageProvider? avatar; // kosong = ikon orang (seperti Home)
  final VoidCallback? onAvatarTap;
  final VoidCallback? onUpgradeTap;
  final VoidCallback? onSettingsTap;

  String _svgColor(Color color) {
    final value = color.toARGB32().toRadixString(16).padLeft(8, '0');
    return '#${value.substring(2)}';
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Expanded(
          child: Row(
            children: [
              GestureDetector(
                onTap: onAvatarTap,
                child: Container(
                  padding: const EdgeInsets.all(2),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 2),
                  ),
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      CircleAvatar(
                        radius: 20,
                        backgroundColor: Colors.transparent,
                        backgroundImage: avatar,
                        child: avatar == null
                            ? const Icon(
                                Icons.person_outline,
                                color: Colors.white,
                                size: 28,
                              )
                            : null,
                      ),
                      if (premiumMonths > 0)
                        Positioned(
                          right: -7,
                          top: -10,
                          child: SvgPicture.string(
                            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path fill="${_svgColor(premiumColor)}" d="M5 20v-2h14v2H5Zm0-3.5L3.73 8.48q-.05 0-.11.01T3.5 8.5Q2.87 8.5 2.44 8.06T2 7t.44-1.06T3.5 5.5 4.56 5.94 5 7q0 .18-.04.32T4.88 7.6L8 9l3.13-4.28q-.27-.2-.45-.52T10.5 3.5Q10.5 2.87 10.94 2.44T12 2t1.06.44.44 1.06q0 .38-.17.7t-.45.52L16 9l3.13-1.4q-.05-.13-.09-.27T19 7q0-.63.44-1.06t1.06-.44 1.06.44T22 7t-.44 1.06-1.06.44q-.05 0-.11-.01t-.11-.01L19 16.5H5Z"/></svg>',
                            width: 22,
                            height: 22,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        Image.asset(
                          'assets/images/wave_hand.png',
                          height: 16,
                          errorBuilder: (c, e, s) =>
                              const Text('👋', style: TextStyle(fontSize: 14)),
                        ),
                        const SizedBox(width: 4),
                        GestureDetector(
                          onTap: onUpgradeTap,
                          behavior: HitTestBehavior.opaque,
                          child: Padding(
                            padding: const EdgeInsets.all(3),
                            child: Icon(
                              Icons.diamond_outlined,
                              color: premiumMonths > 0 ? premiumColor : Colors.white70,
                              size: 16,
                            ),
                          ),
                        ),
                      ],
                    ),
                    Text(
                      subtitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 11, color: Colors.white),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Row(
          children: [
            _Badge(
              child: Row(
                children: [
                  const Icon(Icons.bolt, color: Colors.white, size: 14),
                  Text(
                    ' $points',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 6),
            _Badge(
              child: Row(
                children: [
                  Container(
                    decoration: const BoxDecoration(
                      color: Colors.orange,
                      shape: BoxShape.circle,
                    ),
                    padding: const EdgeInsets.all(2),
                    child: const Icon(
                      Icons.local_fire_department,
                      color: Colors.white,
                      size: 10,
                    ),
                  ),
                  Text(
                    ' $streak',
                    style: const TextStyle(
                      color: Colors.orange,
                      fontWeight: FontWeight.bold,
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 6),
            GestureDetector(
              onTap: onSettingsTap,
              child: const Padding(
                padding: EdgeInsets.all(4),
                child: Icon(
                  Icons.settings_outlined,
                  color: Colors.white,
                  size: 20,
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white.withValues(alpha: 0.3)),
      ),
      child: child,
    );
  }
}
