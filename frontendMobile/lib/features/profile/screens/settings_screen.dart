import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:provider/provider.dart';

import '../../../core/constants/design_tokens.dart';
import '../../../core/widgets/app_avatar.dart';
import '../../../core/services/camera_permission_service.dart';
import '../profile_actions.dart';
import '../providers/current_user_provider.dart';
import '../services/profile_content_service.dart';
import 'about_screen.dart';
import 'change_password_screen.dart';
import 'edit_profile_screen.dart';
import 'help_feedback_screen.dart';
import 'notification_settings_screen.dart';
import 'study_program_screen.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _sound = true;
  bool _autoPlay = true;
  bool _darkMode = false;

  void _open(Widget page) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => page));
  }

  void _showLanguagePicker() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const ListTile(
              title: Text('Bahasa aplikasi', style: DS.itemTitle),
              subtitle: Text('Pilih bahasa yang ingin digunakan'),
            ),
            RadioListTile<String>(
              value: 'Indonesia',
              groupValue: 'Indonesia',
              title: const Text('Bahasa Indonesia'),
              onChanged: (_) => Navigator.pop(sheetContext),
            ),
            RadioListTile<String>(
              value: 'English',
              groupValue: 'Indonesia',
              title: const Text('English'),
              onChanged: (_) {
                Navigator.pop(sheetContext);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Bahasa English segera hadir.')),
                );
              },
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final account = context.watch<CurrentUserProvider>();
    final baseUser = ProfileContentService.user;

    return Scaffold(
      backgroundColor: DS.background,
      appBar: AppBar(
        title: const Text('Pengaturan', style: DS.heading),
        centerTitle: false,
        backgroundColor: DS.background,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
      ),
      body: ListView(
        physics: const BouncingScrollPhysics(),
        padding: EdgeInsets.fromLTRB(
          DS.screenPadding,
          8,
          DS.screenPadding,
          28 + MediaQuery.paddingOf(context).bottom,
        ),
        children: [
          _AccountCard(
            name: account.displayName,
            university: account.displayUniversity,
            isPremium: account.isPremium,
            avatar: account.avatarBytes != null
                ? MemoryImage(account.avatarBytes!)
                : baseUser.avatarAsset == null
                    ? null
                    : AssetImage(baseUser.avatarAsset!),
            onEdit: () => _open(const EditProfileScreen()),
          ),
          const SizedBox(height: 22),
          _SettingsSection(
            title: 'Akun',
            children: [
              _SettingsTile(
                icon: LucideIcons.userRound,
                title: 'Edit profil',
                subtitle: 'Nama, universitas, dan data diri',
                onTap: () => _open(const EditProfileScreen()),
              ),
              _SettingsTile(
                icon: LucideIcons.bookOpen,
                title: 'Program belajar',
                subtitle: 'Atur minat dan target belajarmu',
                onTap: () => _open(const StudyProgramScreen()),
              ),
            ],
          ),
          _SettingsSection(
            title: 'Pengalaman belajar',
            children: [
              _SettingsSwitch(
                icon: LucideIcons.volume2,
                title: 'Suara aplikasi',
                subtitle: 'Putar suara saat mengerjakan latihan',
                value: _sound,
                onChanged: (value) => setState(() => _sound = value),
              ),
              _SettingsSwitch(
                icon: LucideIcons.playCircle,
                title: 'Putar video otomatis',
                subtitle: 'Video dimulai saat halaman dibuka',
                value: _autoPlay,
                onChanged: (value) => setState(() => _autoPlay = value),
              ),
              _SettingsTile(
                icon: LucideIcons.languages,
                title: 'Bahasa',
                subtitle: 'Bahasa Indonesia',
                onTap: _showLanguagePicker,
              ),
              _SettingsSwitch(
                icon: LucideIcons.moon,
                title: 'Mode gelap',
                subtitle: 'Gunakan tema gelap saat belajar malam',
                value: _darkMode,
                onChanged: (value) {
                  setState(() => _darkMode = value);
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Tema akan diterapkan pada versi berikutnya.')),
                  );
                },
              ),
            ],
          ),
          _SettingsSection(
            title: 'Notifikasi dan keamanan',
            children: [
              const _CameraPermissionTile(),
              _SettingsTile(
                icon: LucideIcons.bell,
                title: 'Notifikasi',
                subtitle: 'Atur pengingat belajar dan informasi',
                onTap: () => _open(const NotificationSettingsScreen()),
              ),
              _SettingsTile(
                icon: LucideIcons.lockKeyhole,
                title: 'Ubah password',
                subtitle: 'Perbarui password akun secara berkala',
                onTap: () => _open(const ChangePasswordScreen()),
              ),
            ],
          ),
          _SettingsSection(
            title: 'Dukungan',
            children: [
              _SettingsTile(
                icon: LucideIcons.circleHelp,
                title: 'Bantuan dan saran',
                subtitle: 'Hubungi kami jika kamu menemukan kendala',
                onTap: () => _open(const HelpFeedbackScreen()),
              ),
              _SettingsTile(
                icon: LucideIcons.info,
                title: 'Tentang aplikasi',
                subtitle: 'Versi, kebijakan, dan informasi Sahabat Belajar',
                onTap: () => _open(const AboutScreen()),
              ),
            ],
          ),
          const SizedBox(height: 4),
          TextButton.icon(
            onPressed: () => confirmLogout(context),
            icon: const Icon(LucideIcons.logOut, color: DS.danger, size: 19),
            label: Text('Keluar dari akun', style: DS.button.copyWith(color: DS.danger)),
          ),
          const SizedBox(height: 12),
          Center(child: Text('Sahabat Belajar • Belajar lebih terarah', style: DS.caption)),
        ],
      ),
    );
  }
}

class _CameraPermissionTile extends StatefulWidget {
  const _CameraPermissionTile();

  @override
  State<_CameraPermissionTile> createState() => _CameraPermissionTileState();
}

class _CameraPermissionTileState extends State<_CameraPermissionTile> {
  bool? _granted;

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  Future<void> _refresh() async {
    final granted = await CameraPermissionService.isGranted();
    if (mounted) setState(() => _granted = granted);
  }

  Future<void> _request() async {
    await CameraPermissionService.requestFromSettings(context);
    await _refresh();
  }

  @override
  Widget build(BuildContext context) {
    final granted = _granted == true;
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      leading: _IconBox(icon: Icons.camera_alt_outlined),
      title: const Text('Akses kamera untuk tryout', style: DS.cardTitle),
      subtitle: Text(
        _granted == null
            ? 'Memeriksa izin perangkat...'
            : granted
                ? 'Sudah diizinkan untuk menjaga integritas ujian'
                : 'Wajib diizinkan sebelum mengikuti tryout',
        style: DS.caption.copyWith(color: granted ? DS.success : DS.textSecondary),
      ),
      trailing: granted
          ? const Icon(Icons.check_circle, color: DS.success)
          : TextButton(onPressed: _request, child: const Text('Izinkan')),
      onTap: granted ? null : _request,
    );
  }
}

class _AccountCard extends StatelessWidget {
  const _AccountCard({required this.name, required this.university, required this.isPremium, required this.avatar, required this.onEdit});
  final String name;
  final String university;
  final bool isPremium;
  final ImageProvider? avatar;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: const LinearGradient(colors: [DS.primary, Color(0xFF168DCE)]),
          borderRadius: BorderRadius.circular(18),
          boxShadow: DS.cardShadow,
        ),
        child: Row(
          children: [
            AppAvatar(size: 58, ringWidth: 2, ringColor: Colors.white, image: avatar),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: DS.itemTitle.copyWith(color: Colors.white, fontSize: 17)),
                const SizedBox(height: 4),
                Text(university, maxLines: 1, overflow: TextOverflow.ellipsis, style: DS.caption.copyWith(color: DS.onHeroMuted)),
                const SizedBox(height: 7),
                Text(isPremium ? 'Akun Premium' : 'Akun Free', style: DS.caption.copyWith(color: Colors.white, fontWeight: FontWeight.w600)),
              ]),
            ),
            IconButton(onPressed: onEdit, tooltip: 'Edit profil', icon: const Icon(LucideIcons.pencil, color: Colors.white)),
          ],
        ),
      );
}

class _SettingsSection extends StatelessWidget {
  const _SettingsSection({required this.title, required this.children});
  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 18),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(padding: const EdgeInsets.only(left: 4, bottom: 8), child: Text(title.toUpperCase(), style: DS.label.copyWith(letterSpacing: .5))),
          Container(
            decoration: BoxDecoration(color: DS.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: DS.border)),
            child: Column(children: [for (final (i, child) in children.indexed) ...[if (i > 0) const Divider(height: 1, indent: 60, endIndent: 16), child]]),
          ),
        ]),
      );
}

class _SettingsTile extends StatelessWidget {
  const _SettingsTile({required this.icon, required this.title, required this.subtitle, required this.onTap});
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => ListTile(
        onTap: onTap,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        leading: _IconBox(icon: icon),
        title: Text(title, style: DS.cardTitle),
        subtitle: Text(subtitle, style: DS.caption),
        trailing: const Icon(LucideIcons.chevronRight, size: 18, color: DS.textSecondary),
      );
}

class _SettingsSwitch extends StatelessWidget {
  const _SettingsSwitch({required this.icon, required this.title, required this.subtitle, required this.value, required this.onChanged});
  final IconData icon;
  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) => ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        leading: _IconBox(icon: icon),
        title: Text(title, style: DS.cardTitle),
        subtitle: Text(subtitle, style: DS.caption),
        trailing: Switch(value: value, onChanged: onChanged, activeColor: DS.primary),
      );
}

class _IconBox extends StatelessWidget {
  const _IconBox({required this.icon});
  final IconData icon;

  @override
  Widget build(BuildContext context) => Container(
        width: 36,
        height: 36,
        decoration: BoxDecoration(color: DS.primarySoft, borderRadius: BorderRadius.circular(11)),
        child: Icon(icon, size: 19, color: DS.primary),
      );
}
