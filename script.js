(() => {
  'use strict';

  const WHATSAPP_NUMBER = '2349139995602';
  document.documentElement.classList.add('js-ready');

  function getViewportIntersectionRatio(element) {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return 0;
    const visibleWidth = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
    const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
    return visibleWidth * visibleHeight / (rect.width * rect.height);
  }

  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-nav');

  const closeMenu = () => {
    if (!menuButton || !nav) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
    nav.classList.remove('is-open');
  };

  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
      nav.classList.toggle('is-open', !isOpen);
    });

    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menuButton.focus();
      }
    });
    document.addEventListener('click', event => {
      if (event.target instanceof Element && !event.target.closest('.header-inner')) closeMenu();
    });
  }

  const reelItems = [
    { title: 'UGC & brand content', category: 'UGC & brand', aspect: 'landscape', preview: 'assets/previews/ugc-and-brand-preview-30s.mp4', poster: 'assets/previews/ugc-and-brand-poster.webp' },
    { title: 'AI storytelling', category: 'AI storytelling', aspect: 'portrait', frameClass: 'is-story', preview: 'assets/previews/story-preview-30s.mp4', poster: 'assets/previews/story-poster.webp' },
    { title: 'Social media content', category: 'Social media', aspect: 'landscape', preview: 'assets/previews/social-media-preview-30s.mp4', poster: 'assets/previews/social-media-poster.webp' },
    { title: 'AI animation', category: 'Animation & AI', aspect: 'portrait', frameClass: 'is-animation', preview: 'assets/previews/animation-preview-30s.mp4', poster: 'assets/previews/animation-poster.webp' },
    { title: 'Video editing', category: 'Video editing', aspect: 'landscape', frameClass: 'is-editing', preview: 'assets/previews/editing-preview-30s.mp4', poster: 'assets/previews/editing-poster.webp' },
    { title: 'Another story, told with AI.', category: 'AI storytelling', aspect: 'portrait', preview: 'assets/previews/another-story-preview-30s.mp4', poster: 'assets/previews/another-story-poster.webp' }
  ];
  const REEL_CLIP_SECONDS = 30;
  const reelPlayer = document.querySelector('#reel-player');
  const reelScreen = document.querySelector('.reel-screen');
  const reelVideo = document.querySelector('#reel-video');
  const reelPoster = document.querySelector('#reel-poster');
  const reelStatus = document.querySelector('#reel-status');
  const reelTitle = document.querySelector('#reel-title');
  const reelCategory = document.querySelector('#reel-category');
  const reelCount = document.querySelector('#reel-count');
  const reelSoundButton = document.querySelector('#reel-sound-toggle');
  const reelTimeline = document.querySelector('.reel-timeline');
  const reelTrack = document.querySelector('#reel-track');
  const reelRuler = document.querySelector('#reel-ruler');
  const reelScrubber = document.querySelector('#reel-scrubber');
  const reelPlayheadLine = document.querySelector('#reel-playhead-line');
  const reelPlayheadCap = document.querySelector('#reel-playhead-cap');
  const reelToggle = document.querySelector('#reel-toggle');
  if (reelPlayer && reelScreen && reelVideo && reelPoster && reelStatus && reelTitle && reelCategory && reelCount && reelSoundButton && reelTimeline && reelTrack && reelRuler && reelScrubber && reelPlayheadLine && reelPlayheadCap && reelToggle) {
    let activeReelIndex = 0;
    let manualPause = false;
    let pendingSeek = null;
    let isScrubbing = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    const totalReelSeconds = reelItems.length * REEL_CLIP_SECONDS;
    reelScrubber.max = String(totalReelSeconds);

    function formatReelTime(seconds) {
      const safeSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
      return `${String(Math.floor(safeSeconds / 60)).padStart(2, '0')}:${String(safeSeconds % 60).padStart(2, '0')}`;
    }

    const reelSegments = reelItems.map((item, index) => {
      const button = document.createElement('button');
      button.className = 'reel-segment';
      button.type = 'button';
      button.setAttribute('aria-label', `Play clip ${index + 1}: ${item.title}`);

      const image = document.createElement('img');
      image.className = 'reel-segment-poster';
      image.src = item.poster;
      image.alt = '';
      image.loading = 'lazy';

      const detail = document.createElement('span');
      detail.className = 'reel-segment-detail';
      const number = document.createElement('span');
      number.className = 'reel-segment-number';
      number.textContent = `${String(index + 1).padStart(2, '0')}  ${formatReelTime(index * REEL_CLIP_SECONDS)}`;
      const title = document.createElement('span');
      title.className = 'reel-segment-title';
      title.textContent = item.category;
      detail.append(number, title);
      button.append(image, detail);
      button.addEventListener('click', () => {
        manualPause = false;
        selectReel(index, 0, true);
      });
      reelTrack.append(button);
      return button;
    });

    for (let index = 0; index <= reelItems.length; index += 1) {
      const marker = document.createElement('span');
      marker.textContent = formatReelTime(index * REEL_CLIP_SECONDS);
      reelRuler.append(marker);
    }

    function updatePlayToggle(isPlaying) {
      reelToggle.textContent = isPlaying ? 'PAUSE REEL' : 'PLAY REEL';
      reelToggle.setAttribute('aria-label', isPlaying ? 'Pause reel' : 'Play reel');
      reelToggle.setAttribute('aria-pressed', String(!isPlaying));
    }

    function updateReelTimeline(seconds) {
      const clipSeconds = pendingSeek !== null
        ? pendingSeek
        : Number.isFinite(reelVideo.currentTime) ? reelVideo.currentTime : 0;
      const currentSeconds = Math.min(totalReelSeconds, Math.max(0, seconds === undefined
        ? activeReelIndex * REEL_CLIP_SECONDS + clipSeconds
        : seconds));
      if (!isScrubbing) reelScrubber.value = String(currentSeconds);
      reelScrubber.setAttribute('aria-valuetext', `${formatReelTime(currentSeconds)} of ${formatReelTime(totalReelSeconds)}`);
      const playheadPosition = currentSeconds / totalReelSeconds * 1000;
      reelPlayheadLine.setAttribute('d', `M${playheadPosition} 0V100`);
      reelPlayheadCap.setAttribute('d', `M${playheadPosition - 9} 0h18l-9 9z`);
    }

    function updateActiveSegment() {
      reelSegments.forEach((segment, index) => {
        if (index === activeReelIndex) segment.setAttribute('aria-current', 'true');
        else segment.removeAttribute('aria-current');
      });
    }

    function seekWithinClip(seconds) {
      if (reelVideo.readyState < 1) {
        pendingSeek = seconds;
        updateReelTimeline();
        return;
      }
      const target = Math.min(seconds, Math.max(0, (reelVideo.duration || REEL_CLIP_SECONDS) - 0.1));
      if (Math.abs(reelVideo.currentTime - target) < 0.02) {
        pendingSeek = null;
        updateReelTimeline();
        return;
      }
      pendingSeek = target;
      reelVideo.currentTime = target;
      updateReelTimeline();
    }

    function isActiveReelSource() {
      const expectedSource = new URL(reelItems[activeReelIndex].preview, window.location.href).href;
      return reelVideo.currentSrc === expectedSource;
    }

    function selectReel(index, seekTo, shouldPlay) {
      activeReelIndex = (index + reelItems.length) % reelItems.length;
      const item = reelItems[activeReelIndex];
      reelPlayer.classList.toggle('is-portrait', item.aspect === 'portrait');
      reelTimeline.classList.toggle('is-portrait', item.aspect === 'portrait');
      reelScreen.classList.toggle('is-portrait', item.aspect === 'portrait');
      reelScreen.classList.remove('is-story', 'is-animation', 'is-editing');
      if (item.frameClass) reelScreen.classList.add(item.frameClass);
      reelPoster.src = item.poster;
      reelPoster.alt = `Preview image for ${item.title}`;
      reelTitle.textContent = item.title;
      reelCategory.textContent = item.category;
      reelCount.textContent = `${String(activeReelIndex + 1).padStart(2, '0')} / ${String(reelItems.length).padStart(2, '0')}`;
      updateActiveSegment();
      if (reelVideo.dataset.previewSrc !== item.preview) {
        reelVideo.pause();
        reelVideo.classList.remove('is-visible');
        pendingSeek = seekTo;
        reelVideo.src = item.preview;
        reelVideo.dataset.previewSrc = item.preview;
        reelVideo.load();
      } else {
        seekWithinClip(seekTo);
      }
      updateReelTimeline(activeReelIndex * REEL_CLIP_SECONDS + seekTo);
      if (shouldPlay) playReel();
    }

    function playReel() {
      reelVideo.play().then(() => {
        reelVideo.classList.add('is-visible');
        reelStatus.textContent = reelVideo.muted
          ? 'The reel is playing with sound off.'
          : 'The reel is playing with sound on.';
      }).catch(() => {
        reelStatus.textContent = 'Playback could not start. Tap the speaker to try again.';
      });
    }

    reelVideo.addEventListener('loadedmetadata', () => {
      if (pendingSeek !== null && isActiveReelSource()) seekWithinClip(pendingSeek);
    });
    reelVideo.addEventListener('seeked', () => {
      if (pendingSeek === null || Math.abs(reelVideo.currentTime - pendingSeek) >= 0.1) return;
      pendingSeek = null;
      updateReelTimeline();
    });
    reelVideo.addEventListener('loadeddata', () => {
      if (!reelVideo.paused) reelVideo.classList.add('is-visible');
    });
    reelVideo.addEventListener('timeupdate', () => updateReelTimeline());
    reelVideo.addEventListener('ended', () => {
      if (!manualPause) selectReel(activeReelIndex + 1, 0, true);
    });
    reelVideo.addEventListener('play', () => {
      updatePlayToggle(true);
      reelStatus.textContent = reelVideo.muted
        ? 'The reel is playing with sound off.'
        : 'The reel is playing with sound on.';
    });
    reelVideo.addEventListener('pause', () => updatePlayToggle(false));
    reelVideo.addEventListener('error', () => {
      reelVideo.classList.remove('is-visible');
      reelStatus.textContent = 'This preview could not load. Please try again.';
    });
    reelToggle.addEventListener('click', () => {
      if (reelVideo.paused) {
        manualPause = false;
        playReel();
      } else {
        manualPause = true;
        reelVideo.pause();
      }
    });
    reelScrubber.addEventListener('input', () => {
      isScrubbing = true;
      updateReelTimeline(Number(reelScrubber.value));
    });
    reelScrubber.addEventListener('change', () => {
      const targetSeconds = Number(reelScrubber.value);
      const index = Math.min(reelItems.length - 1, Math.floor(targetSeconds / REEL_CLIP_SECONDS));
      const localTime = targetSeconds - index * REEL_CLIP_SECONDS;
      const resumeAfterSeek = !reelVideo.paused;
      isScrubbing = false;
      manualPause = !resumeAfterSeek;
      selectReel(index, localTime, resumeAfterSeek);
    });
    reelSoundButton.addEventListener('click', () => {
      reelVideo.muted = !reelVideo.muted;
      reelSoundButton.setAttribute('aria-pressed', String(!reelVideo.muted));
      reelSoundButton.setAttribute('aria-label', reelVideo.muted ? 'Turn sound on' : 'Mute reel');
      if (!reelVideo.muted && reelVideo.paused) playReel();
      else reelStatus.textContent = reelVideo.muted ? 'The reel is playing with sound off.' : 'The reel is playing with sound on.';
    });

    updatePlayToggle(false);
    selectReel(0, 0, false);
    if ('IntersectionObserver' in window) {
      const heroObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (getViewportIntersectionRatio(entry.target) === 0) {
            reelVideo.pause();
            return;
          }
          if (!reducedMotion && !saveData) playReel();
        });
      }, { threshold: 0.2 });
      heroObserver.observe(document.querySelector('.hero-visual'));
    }
  }

  const filterButtons = document.querySelectorAll('.filter-chip');
  const projectCards = document.querySelectorAll('.project-card');

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      filterButtons.forEach(chip => {
        const selected = chip === button;
        chip.classList.toggle('is-active', selected);
        chip.setAttribute('aria-pressed', String(selected));
      });

      projectCards.forEach(card => {
        card.hidden = filter !== 'all' && card.dataset.category !== filter;
        if (card.hidden) {
          const video = card.querySelector('.project-video');
          if (video) {
            video.autoplay = false;
            video.pause();
            video.muted = true;
            const soundButton = card.querySelector('.project-sound-toggle');
            if (soundButton) {
              soundButton.setAttribute('aria-pressed', 'false');
              soundButton.setAttribute('aria-label', 'Turn sound on');
            }
          }
        }
      });
    });
  });

  const reviewsMoreButton = document.querySelector('.reviews-more-toggle');
  const extraReviews = document.querySelector('#reviews-more');
  if (reviewsMoreButton && extraReviews) {
    const label = reviewsMoreButton.querySelector('.reviews-more-label');
    const icon = reviewsMoreButton.querySelector('[aria-hidden="true"]');
    reviewsMoreButton.addEventListener('click', () => {
      const expanded = reviewsMoreButton.getAttribute('aria-expanded') === 'true';
      extraReviews.hidden = expanded;
      reviewsMoreButton.setAttribute('aria-expanded', String(!expanded));
      if (label) label.textContent = expanded ? 'View more feedback' : 'Show less';
      if (icon) icon.textContent = expanded ? '↓' : '↑';
    });
  }

  const projectVideos = document.querySelectorAll('.project-video');
  if (projectVideos.length) {
    let playingProjectVideo = null;
    const hoverPlayback = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduceProjectMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveProjectData = Boolean(navigator.connection && navigator.connection.saveData);
    const projectStates = new WeakMap();

    function updateProjectPlayButton(video) {
      const button = video.closest('.project-card').querySelector('.project-play-toggle');
      const isPlaying = !video.paused;
      const title = video.getAttribute('aria-label') || 'project video';
      button.setAttribute('aria-pressed', String(isPlaying));
      button.setAttribute('aria-label', `${isPlaying ? 'Pause' : 'Play'} ${title}`);
      button.querySelector('path').setAttribute('d', isPlaying ? 'M7 5h4v14H7zm6 0h4v14h-4z' : 'M8 5.5v13l11-6.5z');
    }

    function updateProjectSoundButton(video) {
      const button = video.closest('.project-card').querySelector('.project-sound-toggle');
      button.setAttribute('aria-pressed', String(!video.muted));
      button.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Mute sound');
    }

    function loadProjectVideo(video) {
      if (video.hasAttribute('src')) return;
      video.src = video.dataset.src;
      video.load();
    }

    function playProjectVideo(video, userInitiated) {
      const card = video.closest('.project-card');
      const status = card.querySelector('.project-play-status');
      const state = projectStates.get(video);
      if (playingProjectVideo && playingProjectVideo !== video) {
        playingProjectVideo.autoplay = false;
        playingProjectVideo.pause();
        playingProjectVideo.muted = true;
        updateProjectSoundButton(playingProjectVideo);
      }
      playingProjectVideo = video;
      video.autoplay = !userInitiated && !hoverPlayback.matches;
      if (!userInitiated) video.muted = true;
      loadProjectVideo(video);
      video.play().then(() => {
        video.classList.add('is-playing');
        status.hidden = true;
      }).catch(error => {
        video.classList.remove('is-playing');
        if (error.name === 'AbortError') return;
        if (!state.manual && !state.inView && !state.hovered) return;
        status.textContent = error.name === 'NotAllowedError'
          ? 'Autoplay was blocked by your browser. Press Play to start this preview.'
          : 'Preview playback failed. Press Play to try again.';
        status.hidden = false;
      });
    }

    projectVideos.forEach(video => {
      const card = video.closest('.project-card');
      const media = video.closest('.project-image');
      const playButton = card.querySelector('.project-play-toggle');
      const soundButton = card.querySelector('.project-sound-toggle');
      const state = { inView: false, hovered: false, manual: false };
      projectStates.set(video, state);
      const status = document.createElement('span');
      status.className = 'project-play-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      status.hidden = true;
      media.append(status);

      video.loop = true;
      video.addEventListener('play', () => {
        video.classList.add('is-playing');
        updateProjectPlayButton(video);
      });
      video.addEventListener('pause', () => {
        video.classList.remove('is-playing');
        updateProjectPlayButton(video);
      });
      video.addEventListener('error', () => {
        status.textContent = 'This preview could not load.';
        status.hidden = false;
      });
      playButton.addEventListener('click', () => {
        if (video.paused) {
          state.manual = true;
          playProjectVideo(video, true);
        } else {
          state.manual = false;
          video.autoplay = false;
          video.pause();
        }
      });
      soundButton.addEventListener('click', () => {
        video.muted = !video.muted;
        updateProjectSoundButton(video);
        if (!video.muted && video.paused) {
          state.manual = true;
          playProjectVideo(video, true);
        }
      });
      card.addEventListener('pointerover', event => {
        if (!hoverPlayback.matches || event.pointerType === 'touch') return;
        if (event.target instanceof Element && event.target.closest('.project-control')) return;
        if (state.hovered) return;
        state.hovered = true;
        playProjectVideo(video, true);
      });
      card.addEventListener('pointerleave', event => {
        if (!hoverPlayback.matches || event.pointerType === 'touch') return;
        state.hovered = false;
        state.manual = false;
        video.autoplay = false;
        video.pause();
        video.muted = true;
        updateProjectSoundButton(video);
        if (playingProjectVideo === video) playingProjectVideo = null;
      });
      updateProjectPlayButton(video);
      updateProjectSoundButton(video);
    });

    if ('IntersectionObserver' in window) {
      const projectVideoObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const video = entry.target;
          const card = video.closest('.project-card');
          const state = projectStates.get(video);
          const visibleRatio = getViewportIntersectionRatio(video);
          const shouldPlay = visibleRatio >= 0.45 && !card.hidden;
          state.inView = shouldPlay;
          if (visibleRatio > 0 && !card.hidden && !reduceProjectMotion && !saveProjectData) loadProjectVideo(video);
          if (!shouldPlay) {
            if (visibleRatio > 0 && !card.hidden && (state.manual || state.hovered)) return;
            state.manual = false;
            state.hovered = false;
            video.autoplay = false;
            video.pause();
            video.muted = true;
            updateProjectSoundButton(video);
            if (playingProjectVideo === video) playingProjectVideo = null;
            return;
          }

          if (hoverPlayback.matches) {
            if (state.hovered) playProjectVideo(video, false);
            return;
          }
          if (!reduceProjectMotion && !saveProjectData) playProjectVideo(video, false);
        });
      }, { threshold: [0, 0.45, 0.7] });
      projectVideos.forEach(video => projectVideoObserver.observe(video));
    }
  }

  const form = document.querySelector('#inquiry-form');
  const formNote = document.querySelector('#form-note');
  if (form && formNote) {
    const inquiryType = form.querySelector('#inquiry-type');
    const contentType = form.querySelector('#content-type');
    const contentTypeLabel = form.querySelector('label[for="content-type"]');
    const classOptionField = form.querySelector('#class-option-field');
    const classOption = form.querySelector('#budget');
    const detailsLabel = form.querySelector('#details-label');
    const detailsField = form.querySelector('#details');
    const companyLabel = form.querySelector('#company-label');
    const companyField = form.querySelector('#company');
    const formKicker = form.querySelector('.form-kicker');

    function updateInquiryPath() {
      if (!inquiryType || !contentType || !contentTypeLabel || !classOptionField || !detailsLabel || !detailsField) return;
      const isLearningInquiry = inquiryType.value === 'AI class or coaching';
      classOptionField.hidden = !isLearningInquiry;
      if (companyLabel) companyLabel.hidden = isLearningInquiry;
      if (companyField) companyField.hidden = isLearningInquiry;
      if (!isLearningInquiry && classOption) classOption.value = '';
      if (isLearningInquiry && (!contentType.value || contentType.value === 'AI video production' || contentType.value === 'UGC or brand content')) {
        contentType.value = 'AI coaching';
      } else if (!isLearningInquiry && (contentType.value === 'AI coaching' || contentType.value === 'AI classes')) {
        contentType.value = '';
      }
      contentTypeLabel.textContent = isLearningInquiry ? 'What would you like to learn?' : 'What are you looking to create?';
      detailsLabel.textContent = isLearningInquiry ? 'What would you like help with?' : 'Tell me about your project';
      if (formKicker) formKicker.textContent = isLearningInquiry ? 'Share your learning goals' : 'Tell me a little about it';
      detailsField.placeholder = isLearningInquiry
        ? 'Your experience, learning goals, or questions.'
        : 'The idea, audience, platform, goals—anything useful to know.';
    }

    if (inquiryType) inquiryType.addEventListener('change', updateInquiryPath);
    updateInquiryPath();

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const isLearningInquiry = data.get('inquiryType') === 'AI class or coaching';
      const detailsHeading = isLearningInquiry ? 'Learning goals / questions:' : 'Project details:';
      const messageLines = [
        'Hello Precious, I would like to make an inquiry.',
        `Inquiry type: ${data.get('inquiryType')}`,
        `Name: ${data.get('name')}`,
        `Company/Brand: ${data.get('company') || 'Not provided'}`,
        `Email: ${data.get('email')}`,
        `Content or learning focus: ${data.get('contentType')}`
      ];
      if (isLearningInquiry && data.get('budget')) messageLines.push(`Class option: ${data.get('budget')}`);
      messageLines.push('', detailsHeading, data.get('details'));

      const message = messageLines.join('\n');

      formNote.textContent = 'Opening WhatsApp with your inquiry. Review the draft and send it there.';
      window.location.assign(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`);
    });
  }

  const year = document.querySelector('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-ready');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('[data-reveal]').forEach(element => revealObserver.observe(element));
  }
})();
