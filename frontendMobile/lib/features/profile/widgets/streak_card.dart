import 'package:flutter/material.dart';

import '../../../core/constants/design_tokens.dart';
import '../../../core/widgets/app_pill.dart';
import '../../../core/widgets/app_section_card.dart';
import '../models/profile_models.dart';

/// Kartu "Streak Belajar": jumlah hari beruntun + status tujuh hari.
class StreakCard extends StatelessWidget {
  const StreakCard({
    super.key,
    required this.streak,
    required this.week,
    this.status,
    this.canRestore,
    this.restoreRemaining,
    this.restorableStreak,
    this.missedDaysCount = 0,
    this.maxMissedBeforeReset = 3,
    this.isBroken = false,
    this.onRestore,
  });

  final int streak;
  final List<StreakDay> week;
  final String? status;
  final bool? canRestore;
  final int? restoreRemaining;
  final int? restorableStreak;
  final int missedDaysCount;
  final int maxMissedBeforeReset;
  final bool isBroken;
  final VoidCallback? onRestore;

  @override
  Widget build(BuildContext context) {
    return AppSectionCard(
      title: 'Streak Belajar',
      badge: AppPill(
        label: '${isBroken ? 0 : streak} hari',
        tone: AppPillTone.warning,
      ),
      children: [
        Row(
          spacing: 6,
          children: [for (final d in week) Expanded(child: _DayTile(day: d))],
        ),
        Text(
          isBroken
              ? 'Streak telah reset ke 0. Mulai lagi dengan belajar hari ini.'
              : status == 'at_risk'
              ? 'Selesaikan misi hari ini agar streak tetap aman.'
              : 'Pertahankan streak-mu dengan menyelesaikan misi harian.',
          style: DS.caption.copyWith(
            color: isBroken ? DS.danger : DS.textSecondary,
          ),
        ),
        if (!isBroken && maxMissedBeforeReset > 0)
          Text(
            'Awas, $missedDaysCount/$maxMissedBeforeReset hari terlewat. '
            'Jika $maxMissedBeforeReset hari merah, streak akan hangus.',
            style: DS.caption.copyWith(
              color: missedDaysCount > 0 ? DS.danger : DS.textSecondary,
            ),
          ),
        if (canRestore == true && onRestore != null)
          OutlinedButton.icon(
            onPressed: onRestore,
            icon: const Icon(Icons.restore),
            label: Text('Pulihkan streak (${restoreRemaining ?? 0} tersisa)'),
          ),
      ],
    );
  }
}

class _DayTile extends StatelessWidget {
  const _DayTile({required this.day});

  final StreakDay day;

  @override
  Widget build(BuildContext context) {
    final (Color bg, Color color, String? symbol) = switch (day.status) {
      StreakDayStatus.done => (DS.success, Colors.white, '✓'),
      StreakDayStatus.missed => (DS.danger, Colors.white, '✕'),
      StreakDayStatus.upcoming => (DS.borderSoft, DS.textSecondary, null),
    };

    return Column(
      mainAxisSize: MainAxisSize.min,
      spacing: 6,
      children: [
        Container(
          width: 34,
          height: 34,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
          child: symbol == null
              ? null
              : Text(
                  symbol,
                  style: TextStyle(
                    color: color,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    height: 1,
                  ),
                ),
        ),
        Text(day.label, style: DS.caption.copyWith(fontSize: 11, height: 1.2)),
      ],
    );
  }
}
