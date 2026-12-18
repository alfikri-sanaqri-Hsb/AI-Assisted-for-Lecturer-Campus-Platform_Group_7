import 'package:flutter/material.dart';

import '../../../core/network/api_config.dart';

class TestimonialList extends StatelessWidget {
  const TestimonialList({super.key, this.items = const []});
  final List<Map<String, dynamic>> items;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: items.isEmpty
            ? [
                _buildTestimonialItem(
                  name: 'Alfikri Sanaqri Hsb',
                  university: 'STEI-K ITB',
                  message: 'Rekom banget buat adik-adik yang pengen ngejar ptn impian, materinya asik dan mudah dipahami',
                  imagePath: 'assets/images/foto_alfi.jpeg',
                ),
                const SizedBox(height: 16),

                _buildTestimonialItem(
                  name: 'Ryan Fikri Ramadhan',
                  university: 'Kedokteran UNDIP',
                  message: 'AYO!! yang mau lulus kayak abang, langsung saja berlangganan fitur premiumnya, WORTH IT BANGETTT! Terimakasih untuk mentor-mentor yang baikk hatiiii',
                  imagePath: 'assets/images/foto_ryan.jpeg',
                ),
                const SizedBox(height: 16),

                _buildTestimonialItem(
                  name: 'Fauzan',
                  university: 'Kedokteran UGM',
                  message: 'Aplikasinya sangat membantu aku lulus ke PTN impianku. Fitur misi hariannya sangat membantu aku untuk mengerjakan soal-soal setiap harinya',
                  imagePath: 'assets/images/foto_ojan.jpeg',
                ),
              ]
            : [
                for (final (index, item) in items.indexed) ...[
                  if (index > 0) const SizedBox(height: 16),
                  _buildTestimonialItem(
                    name: item['name']?.toString() ?? 'Siswa',
                    university: item['university']?.toString() ?? '',
                    message: item['message']?.toString() ?? '',
                    imageUrl: _imageUrl(item),
                  ),
                ],
              ],
      ),
    );
  }

  Widget _buildTestimonialItem({
    required String name,
    required String university,
    required String message,
    String? imagePath,
    String? imageUrl,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _avatar(name, imagePath: imagePath, imageUrl: imageUrl),
        const SizedBox(width: 12),

        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: Colors.black87,
                      ),
                    ),
                  ),
                  if (university.isNotEmpty) ...[
                    const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 4),
                      child: Text(
                        '•',
                        style: TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                    ),
                    Flexible(
                      child: Text(
                        university,
                        style: const TextStyle(
                          fontSize: 11,
                          color: Colors.black54,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 6),

              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0F0F0),
                  borderRadius: const BorderRadius.only(
                    topRight: Radius.circular(12),
                    bottomLeft: Radius.circular(12),
                    bottomRight: Radius.circular(12),
                  ),
                ),
                child: Text(
                  message,
                  style: const TextStyle(
                    fontSize: 11,
                    color: Colors.black87,
                    height: 1.4,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  String? _imageUrl(Map<String, dynamic> item) {
    final sources = <Map<String, dynamic>>[
      item,
      for (final nestedKey in ['user', 'student', 'author', 'profile'])
        if (item[nestedKey] is Map)
          Map<String, dynamic>.from(item[nestedKey] as Map),
    ];

    const keys = [
      'photo_url',
      'photoUrl',
      'avatar_url',
      'avatarUrl',
      'profile_photo_url',
      'profilePhotoUrl',
      'profile_photo',
      'profilePhoto',
      'profile_image_url',
      'profileImageUrl',
      'profile_image',
      'profileImage',
      'profile_picture',
      'profilePicture',
      'image_url',
      'imageUrl',
      'avatar',
      'image',
      'photo',
    ];

    for (final source in sources) {
      for (final key in keys) {
        final raw = source[key];
        final value = (raw is Map
                ? (raw['url'] ?? raw['secure_url'] ?? raw['path'])
                : raw)
            ?.toString()
            .trim();
        if (value == null || value.isEmpty || value == 'null') continue;

        if (value.startsWith('data:image/')) return value;

        final uri = Uri.tryParse(value) ?? Uri.tryParse(Uri.encodeFull(value));
        if (uri == null) continue;
        if (uri.hasScheme) {
          final scheme = uri.scheme.toLowerCase();
          if (scheme != 'http' && scheme != 'https') continue;
          if (uri.host == 'localhost' || uri.host == '127.0.0.1') {
            final api = Uri.parse(ApiConfig.baseUrl);
            return uri
                .replace(
                  scheme: api.scheme,
                  host: api.host,
                  port: api.hasPort ? api.port : null,
                )
                .toString();
          }
          return uri.toString();
        }
        if (value.startsWith('//')) return 'https:$value';
        final base = Uri.parse(ApiConfig.baseUrl);
        return value.startsWith('/')
            ? base.replace(path: value).toString()
            : base.resolve(value).toString();
      }
    }
    return null;
  }

  Widget _avatar(String name, {String? imagePath, String? imageUrl}) {
    if (imageUrl != null) {
      if (imageUrl.startsWith('data:image/')) {
        try {
          final bytes = UriData.parse(imageUrl).contentAsBytes();
          return CircleAvatar(
            radius: 22,
            backgroundColor: const Color(0xFFEAF4FF),
            child: ClipOval(
              child: Image.memory(
                bytes,
                width: 44,
                height: 44,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => _initials(name),
              ),
            ),
          );
        } catch (_) {
          // Fall through to initials if data URI is malformed.
        }
      } else {
        return CircleAvatar(
          radius: 22,
          backgroundColor: const Color(0xFFEAF4FF),
          child: ClipOval(
            child: Image.network(
              imageUrl,
              width: 44,
              height: 44,
              fit: BoxFit.cover,
              loadingBuilder: (context, child, progress) =>
                  progress == null ? child : _initials(name),
              errorBuilder: (_, _, _) => _initials(name),
            ),
          ),
        );
      }
    }
    if (imagePath != null) {
      return CircleAvatar(
        radius: 22,
        backgroundImage: AssetImage(imagePath),
        backgroundColor: Colors.grey[300],
      );
    }
    return CircleAvatar(
      radius: 22,
      backgroundColor: const Color(0xFFEAF4FF),
      child: _initials(name),
    );
  }

  Widget _initials(String name) => Text(
    name.trim().isEmpty ? 'S' : name.trim()[0].toUpperCase(),
    style: const TextStyle(
      color: Color(0xFF167BC0),
      fontWeight: FontWeight.w700,
    ),
  );
}
