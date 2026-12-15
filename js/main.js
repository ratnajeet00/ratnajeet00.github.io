// ============================================================
// RATNAJEET PATIL — EDITORIAL PORTFOLIO
// Animations (GSAP + CSS fallback) · theme · nav · filters
// ============================================================

// Flag for the no-anim safety net in CSS (if this file never runs)
window.__portfolioReady = true;

document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    var body = document.body;
    var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── Footer year ──
    var yearElement = document.getElementById('current-year');
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // ── Local time in Pune (IST) ──
    var localTime = document.getElementById('local-time');
    if (localTime) {
        var istClock = new Intl.DateTimeFormat('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'Asia/Kolkata'
        });
        var tickClock = function () {
            localTime.textContent = istClock.format(new Date());
            localTime.setAttribute('datetime', new Date().toISOString());
        };
        tickClock();
        window.setInterval(tickClock, 30000);
    }

    // ── Theme toggle (light/dark) ──
    var themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        var savedTheme = localStorage.getItem('theme');
        var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        var theme = savedTheme || (systemDark ? 'dark' : 'light');

        function applyTheme(t) {
            document.documentElement.setAttribute('data-theme', t);
            themeToggle.setAttribute(
                'aria-label',
                t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            );
            var metaTheme = document.querySelector('meta[name="theme-color"]');
            if (metaTheme) {
                metaTheme.setAttribute('content', t === 'dark' ? '#121216' : '#f3f1ec');
            }
        }

        applyTheme(theme);

        themeToggle.addEventListener('click', function () {
            theme = theme === 'dark' ? 'light' : 'dark';
            localStorage.setItem('theme', theme);
            applyTheme(theme);
        });
    }

    // ── Register GSAP plugins ──
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);
        gsap.defaults({ ease: 'power2.out' });
    }

    // ============================================
    // PAGE LOADER
    // ============================================
    var loader = document.getElementById('loader');
    var heroTitle = document.getElementById('hero-heading');

    function revealHeroTitle() {
        if (heroTitle) heroTitle.classList.add('revealed');
    }

    if (loader && !prefersReducedMotion) {
        body.style.overflow = 'hidden';

        setTimeout(function () {
            loader.classList.add('reveal');
        }, 80);

        // Reveal content as the loader slides away (avoids a blank beat)
        setTimeout(function () {
            loader.classList.add('loaded');
            body.style.overflow = '';
            revealHeroTitle();
            initAnimations();
            if (typeof ScrollTrigger !== 'undefined') {
                ScrollTrigger.refresh();
            }
        }, 800);

        // Remove only after the slide-up transition (0.65s) has finished
        setTimeout(function () {
            loader.remove();
        }, 1500);
    } else {
        if (loader) loader.remove();
        body.style.overflow = '';
        revealHeroTitle();
        initAnimations();
    }

    // ============================================
    // NAVBAR — auto-hide + scroll background + progress
    // ============================================
    var navbar = document.getElementById('navbar');
    var siteHeader = document.getElementById('site-header');
    var progressBar = document.getElementById('scroll-progress-bar');
    var toTop = document.getElementById('to-top');
    var lastScrollY = 0;
    var ticking = false;

    function handleScrollUI() {
        var currentScrollY = window.scrollY;

        if (navbar) {
            navbar.classList.toggle('scrolled', currentScrollY > 60);
        }

        if (siteHeader) {
            if (currentScrollY > lastScrollY && currentScrollY > 200) {
                siteHeader.classList.add('nav-hidden');
            } else {
                siteHeader.classList.remove('nav-hidden');
            }
        }

        if (toTop) {
            toTop.classList.toggle('visible', currentScrollY > 600);
        }

        if (progressBar) {
            var doc = document.documentElement;
            var max = doc.scrollHeight - window.innerHeight;
            var p = max > 0 ? Math.min(currentScrollY / max, 1) : 0;
            progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
        }

        updateActiveNav();

        lastScrollY = currentScrollY;
        ticking = false;
    }

    window.addEventListener('scroll', function () {
        if (!ticking) {
            requestAnimationFrame(handleScrollUI);
            ticking = true;
        }
    });

    // ── Back to top ──
    if (toTop) {
        toTop.addEventListener('click', function () {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
        });
    }

    // ============================================
    // MOBILE MENU
    // ============================================
    var hamburger = document.getElementById('hamburger');
    var mobileMenu = document.getElementById('mobile-menu');
    var mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

    function setMenu(open) {
        if (!hamburger || !mobileMenu) return;
        hamburger.classList.toggle('active', open);
        mobileMenu.classList.toggle('active', open);
        hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
        hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        // Keep the header (logo + close button) above the overlay
        if (siteHeader) siteHeader.classList.toggle('menu-open', open);
        body.style.overflow = open ? 'hidden' : '';
    }

    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', function () {
            setMenu(!mobileMenu.classList.contains('active'));
        });

        mobileNavLinks.forEach(function (link) {
            link.addEventListener('click', function () {
                setMenu(false);
            });
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
                setMenu(false);
                hamburger.focus();
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 940 && mobileMenu.classList.contains('active')) {
                setMenu(false);
            }
        });
    }

    // ============================================
    // ACTIVE NAV LINK HIGHLIGHTING (scroll spy)
    // ============================================
    // Position-based spy: ratio-based observers never reach their threshold
    // on sections taller than the viewport, so scroll position is used.
    var sections = Array.prototype.slice.call(document.querySelectorAll('section[id]'));
    var navLinks = document.querySelectorAll('#navbar ul li a');
    var currentSectionId = '';

    function updateActiveNav() {
        if (!sections.length) return;
        var probe = window.scrollY + 140;
        var activeId = sections[0].id;

        for (var i = 0; i < sections.length; i++) {
            if (sections[i].offsetTop <= probe) {
                activeId = sections[i].id;
            } else {
                break;
            }
        }

        if (activeId === currentSectionId) return;
        currentSectionId = activeId;

        navLinks.forEach(function (link) {
            var isActive = link.getAttribute('href') === '#' + activeId;
            link.classList.toggle('current', isActive);
            if (isActive) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
        updatePageTitleForSection(activeId);
    }

    function updatePageTitleForSection(sectionId) {
        var baseName = 'Ratnajeet Patil';
        var pageTitle = baseName;

        switch (sectionId) {
            case 'about': pageTitle = 'About — ' + baseName; break;
            case 'projects': pageTitle = 'Projects — ' + baseName; break;
            case 'skills': pageTitle = 'Skills — ' + baseName; break;
            case 'experience': pageTitle = 'Experience — ' + baseName; break;
            case 'education': pageTitle = 'Education — ' + baseName; break;
            case 'research': pageTitle = 'Research — ' + baseName; break;
            default: pageTitle = baseName + ' | Software Engineer';
        }

        document.title = pageTitle;
    }

    // ============================================
    // PROJECT FILTERING
    // ============================================
    var filterBtns = document.querySelectorAll('.filter-btn');
    var projectItems = document.querySelectorAll('.project-item');

    filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            filterBtns.forEach(function (b) {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');

            var filterValue = btn.getAttribute('data-filter');
            var visibleIndex = 0;

            projectItems.forEach(function (item) {
                var shouldShow = filterValue === 'all' || item.getAttribute('data-category') === filterValue;

                if (typeof gsap !== 'undefined') {
                    if (shouldShow) {
                        item.style.display = ''; // restore CSS grid layout
                        gsap.fromTo(item,
                            { opacity: 0, y: 14 },
                            {
                                opacity: 1,
                                y: 0,
                                duration: 0.35,
                                delay: visibleIndex * 0.04,
                                overwrite: 'auto'
                            }
                        );
                        visibleIndex++;
                    } else {
                        gsap.to(item, {
                            opacity: 0,
                            y: 10,
                            duration: 0.2,
                            overwrite: 'auto',
                            onComplete: function () { item.style.display = 'none'; }
                        });
                    }
                } else {
                    item.style.display = shouldShow ? '' : 'none';
                    item.style.opacity = shouldShow ? '1' : '0';
                }
            });
        });
    });

    // ============================================
    // SMOOTH ANCHOR SCROLL
    // ============================================
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (e) {
            var href = link.getAttribute('href');
            if (!href || href === '#') return;

            var target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                var offsetTop = target.offsetTop - 80;
                window.scrollTo({
                    top: offsetTop,
                    behavior: prefersReducedMotion ? 'auto' : 'smooth'
                });
                if (history.pushState) {
                    history.pushState(null, null, href);
                }
            }
        });
    });

    // ============================================
    // ANIMATIONS INIT
    // ============================================
    function initAnimations() {
        if (prefersReducedMotion) {
            document.querySelectorAll('.reveal-element, .stagger-children').forEach(function (el) {
                el.classList.add('revealed');
            });
            return;
        }

        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
            initGSAPAnimations();
        } else {
            initFallbackAnimations();
        }
    }

    // ============================================
    // GSAP SCROLL ANIMATIONS
    // ============================================
    function delayFromClass(el) {
        if (el.classList.contains('delay-4')) return 0.32;
        if (el.classList.contains('delay-3')) return 0.24;
        if (el.classList.contains('delay-2')) return 0.16;
        if (el.classList.contains('delay-1')) return 0.08;
        return 0;
    }

    function initGSAPAnimations() {
        // GSAP drives inline styles — silence the CSS transitions that would
        // otherwise lag behind (and double up on) the tween values.
        document.documentElement.classList.add('gsap-anim');

        // ── Reveal elements — fade + slide (hero uses its delay classes) ──
        gsap.utils.toArray('.reveal-element').forEach(function (el) {
            gsap.fromTo(el,
                { y: 24, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.6,
                    delay: delayFromClass(el),
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 93%',
                        toggleActions: 'play none none none'
                    }
                }
            );
        });

        // ── Stagger children (skill chips) ──
        gsap.utils.toArray('.stagger-children').forEach(function (container) {
            gsap.fromTo(
                container.querySelectorAll('.stagger-item'),
                { y: 14, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.45,
                    stagger: 0.03,
                    scrollTrigger: {
                        trigger: container,
                        start: 'top 93%',
                        toggleActions: 'play none none none'
                    }
                }
            );
        });

        // ── Scroll indicator fade out ──
        var scrollIndicator = document.querySelector('.scroll-indicator');
        if (scrollIndicator) {
            gsap.to(scrollIndicator, {
                opacity: 0,
                y: 15,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.hero',
                    start: 'top top',
                    end: '15% top',
                    scrub: true
                }
            });
        }

        // ── Hero content parallax on scroll ──
        var heroContent = document.querySelector('.hero-content');
        if (heroContent) {
            gsap.to(heroContent, {
                y: -70,
                opacity: 0.25,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.hero',
                    start: 'top top',
                    end: 'bottom top',
                    scrub: true
                }
            });
        }
    }

    // ============================================
    // FALLBACK ANIMATIONS (no GSAP)
    // ============================================
    function initFallbackAnimations() {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

        document.querySelectorAll('.reveal-element, .stagger-children').forEach(function (el) {
            revealObserver.observe(el);
        });
    }

    // ── Initial state: hash first, then position-based spy ──
    var initialSection = window.location.hash ? window.location.hash.substring(1) : '';
    if (initialSection) {
        updatePageTitleForSection(initialSection);
        currentSectionId = initialSection;
    }
    updateActiveNav();
});
