import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import 'dart:async';

class PromoBanner extends StatefulWidget {
  const PromoBanner({
    super.key,
    this.onTap,
    this.banners = const [],
    this.isLoading = false,
  });
  final VoidCallback? onTap;
  final List<Map<String, dynamic>> banners;
  final bool isLoading;

  @override
  State<PromoBanner> createState() => _PromoBannerState();
}

class _PromoBannerState extends State<PromoBanner> {
  final PageController _pageController = PageController(viewportFraction: 1.0);
  int _currentPage = 0;
  Timer? _timer;

  final List<String> _promoImages = [
    'assets/images/promo_1.png',
    'assets/images/promo_2.png',
  ];

  List<String> _imagesFor(List<Map<String, dynamic>> banners) => banners
      .map((b) => b['image_url']?.toString())
      .whereType<String>()
      .where((v) => v.isNotEmpty)
      .toList();

  List<String> _bannerKeys(List<Map<String, dynamic>> banners) => banners
      .map(
        (banner) =>
            '${banner['image_url']}|${banner['updated_at'] ?? banner['updatedAt']}|${banner['title']}',
      )
      .toList();

  List<String> get _images => _imagesFor(widget.banners);

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 3), (Timer timer) {
      if (widget.isLoading) return;
      final pageCount = (_images.isEmpty ? _promoImages : _images).length;
      if (pageCount > 1 && _currentPage < pageCount - 1) {
        _currentPage++;
      } else {
        _currentPage = 0;
      }

      if (_pageController.hasClients) {
        _pageController.animateToPage(
          _currentPage,
          duration: const Duration(milliseconds: 500),
          curve: Curves.easeInOut,
        );
      }
    });
  }

  @override
  void didUpdateWidget(covariant PromoBanner oldWidget) {
    super.didUpdateWidget(oldWidget);
    final newImages = _images;
    final bannersChanged = !listEquals(
      _bannerKeys(oldWidget.banners),
      _bannerKeys(widget.banners),
    );
    if (oldWidget.isLoading != widget.isLoading || bannersChanged) {
      _currentPage = 0;
      if (_pageController.hasClients) _pageController.jumpToPage(0);
    }
    if (bannersChanged) {
      for (final url in newImages) {
        PaintingBinding.instance.imageCache.evict(NetworkImage(url));
      }
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.isLoading) {
      return SizedBox(
        height: 140,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8),
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF167BC0), Color(0xFF3FA9F5)],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: const Center(
              child: SizedBox.square(
                dimension: 26,
                child: CircularProgressIndicator(
                  color: Colors.white,
                  strokeWidth: 2.5,
                ),
              ),
            ),
          ),
        ),
      );
    }
    return SizedBox(
      height: 140,
      child: PageView.builder(
        controller: _pageController,
        onPageChanged: (int page) {
          setState(() {
            _currentPage = page;
          });
        },
        itemCount: (_images.isEmpty ? _promoImages : _images).length,
        itemBuilder: (context, index) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8.0),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: widget.onTap,
                  borderRadius: BorderRadius.circular(16),
                  child: (_images.isEmpty
                      ? Image.asset(_promoImages[index], fit: BoxFit.cover)
                      : Image.network(
                          _images[index],
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => Image.asset(
                            _promoImages[index % _promoImages.length],
                            fit: BoxFit.cover,
                          ),
                        )),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
