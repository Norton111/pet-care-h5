/**
 * 关爱宠物 · 横屏互动长页面 H5
 * 主交互逻辑 v3.0
 */
(function () {
  'use strict';

  // ====== DOM 缓存 ======
  var wrapper = document.getElementById('scroll-wrapper');
  var scenes = document.querySelectorAll('.scene');
  var navDots = document.querySelectorAll('.nav-dot');
  var progressBar = document.getElementById('progress-bar');

  // ====== 1. 横向滚动 & 进度条 ======
  function updateProgress() {
    var scrollLeft = wrapper.scrollLeft;
    var maxScroll = wrapper.scrollWidth - wrapper.clientWidth;
    var pct = maxScroll > 0 ? (scrollLeft / maxScroll) * 100 : 0;
    progressBar.style.width = pct + '%';
  }

  // 计算每个场景的起始位置
  function getSceneOffsets() {
    var offsets = [];
    var acc = 0;
    for (var i = 0; i < scenes.length; i++) {
      offsets.push(acc);
      acc += scenes[i].offsetWidth;
    }
    return offsets;
  }

  // 更新导航点
  function updateNavDots() {
    var scrollLeft = wrapper.scrollLeft;
    var offsets = getSceneOffsets();
    var activeIdx = 0;
    for (var i = offsets.length - 1; i >= 0; i--) {
      if (scrollLeft >= offsets[i] - window.innerWidth * 0.3) {
        activeIdx = i;
        break;
      }
    }
    for (var j = 0; j < navDots.length; j++) {
      if (j === activeIdx) {
        navDots[j].classList.add('active');
      } else {
        navDots[j].classList.remove('active');
      }
    }
  }

  var scrollTimer = null;
  wrapper.addEventListener('scroll', function () {
    if (scrollTimer) cancelAnimationFrame(scrollTimer);
    scrollTimer = requestAnimationFrame(function () {
      updateProgress();
      updateNavDots();
      checkVisibility();
    });
  }, { passive: true });

  // 导航点点击
  for (var d = 0; d < navDots.length; d++) {
    (function (dot) {
      dot.addEventListener('click', function () {
        var idx = parseInt(this.getAttribute('data-scene'));
        var offsets = getSceneOffsets();
        if (offsets[idx] !== undefined) {
          wrapper.scrollTo({ left: offsets[idx], behavior: 'smooth' });
        }
      });
    })(navDots[d]);
  }

  // "开始探索"按钮
  document.getElementById('start-btn').addEventListener('click', function () {
    var offsets = getSceneOffsets();
    wrapper.scrollTo({ left: offsets[1], behavior: 'smooth' });
  });

  // ====== 2. 鼠标滚轮转横向滚动（PC 兼容） ======
  wrapper.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      wrapper.scrollLeft += e.deltaY * 1.2;
    }
  }, { passive: false });

  // ====== 3. 插画故事场景 - 点击展开 + 点击后跳页 ======
  var storyScenes = [
    { hint: 'hint-adopt', box: 'story-adopt-box', sceneIdx: 1 },
    { hint: 'hint-feeding', box: 'story-feeding-box', sceneIdx: 2 },
    { hint: 'hint-companion', box: 'story-companion-box', sceneIdx: 3 },
    { hint: 'hint-stray', box: 'story-stray-box', sceneIdx: 4 }
  ];

  storyScenes.forEach(function (item) {
    var hint = document.getElementById(item.hint);
    var box = document.getElementById(item.box);
    if (!hint || !box) return;

    // 点击提示文字，隐藏提示并显示故事框
    hint.addEventListener('click', function (e) {
      e.stopPropagation();
      this.classList.add('hidden');
      box.classList.add('visible');
    });

    // 点击故事框，跳转到下一个场景
    box.addEventListener('click', function (e) {
      e.stopPropagation();
      var offsets = getSceneOffsets();
      var nextIdx = item.sceneIdx + 1;
      if (nextIdx < scenes.length && offsets[nextIdx] !== undefined) {
        wrapper.scrollTo({ left: offsets[nextIdx], behavior: 'smooth' });
      }
    });

    // 也允许点击场景背景触发
    var parentScene = hint.closest('.scene');
    if (parentScene) {
      parentScene.addEventListener('click', function (e) {
        if (e.target.closest('.story-text-box') || e.target.closest('.scroll-arrow')) return;
        hint.classList.add('hidden');
        box.classList.add('visible');
      });
    }
  });

  // ====== 4. 视频模块 ======
  var videoOverlays = document.querySelectorAll('.video-play-overlay');
  var videos = document.querySelectorAll('.video-card video');

  for (var v = 0; v < videoOverlays.length; v++) {
    (function (overlay, idx) {
      overlay.addEventListener('click', function () {
        var video = videos[idx];
        if (!video) return;
        if (video.paused) {
          video.muted = false;
          var playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.then(function () {
              overlay.classList.add('hidden');
            }).catch(function () {
              // 浏览器策略限制，静音播放
              video.muted = true;
              video.play();
              overlay.classList.add('hidden');
            });
          }
        }
      });
    })(videoOverlays[v], v);
  }

  for (var vi = 0; vi < videos.length; vi++) {
    (function (video, idx) {
      video.addEventListener('pause', function () {
        videoOverlays[idx].classList.remove('hidden');
      });
      video.addEventListener('ended', function () {
        videoOverlays[idx].classList.remove('hidden');
      });
      video.addEventListener('click', function () {
        if (!this.paused) {
          this.pause();
        }
      });
    })(videos[vi], vi);
  }

  // ====== 5. 组图画廊 & 灯箱 ======
  var galleryItems = document.querySelectorAll('.gallery-item');
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var lightboxNav = document.getElementById('lightbox-nav');
  var lightboxClose = document.getElementById('lightbox-close');
  var lightboxPrev = document.getElementById('lightbox-prev');
  var lightboxNext = document.getElementById('lightbox-next');
  var currentLightboxIdx = 0;

  var galleryImages = [
    { src: 'assets/images/gallery-cat1.jpg', alt: '白色波斯猫' },
    { src: 'assets/images/gallery-dog1.jpg', alt: '柯基犬' },
    { src: 'assets/images/gallery-cat2.jpg', alt: '黑色小猫' },
    { src: 'assets/images/gallery-dog2.jpg', alt: '金毛犬' },
    { src: 'assets/images/gallery-cat3.jpg', alt: '橘猫' },
    { src: 'assets/images/gallery-dog3.jpg', alt: '柴犬' },
    { src: 'assets/images/gallery-rabbit.jpg', alt: '兔子' },
    { src: 'assets/images/gallery-catdog.jpg', alt: '猫狗同眠' },
    { src: 'assets/images/gallery-hamster.jpg', alt: '仓鼠' },
    { src: 'assets/images/gallery-bird.jpg', alt: '小鸟' },
    { src: 'assets/images/gallery-kitten.jpg', alt: '小橘猫' },
    { src: 'assets/images/gallery-puppy.jpg', alt: '柴犬幼犬' }
  ];

  function openLightbox(idx) {
    currentLightboxIdx = idx;
    lightboxImg.src = galleryImages[idx].src;
    lightboxImg.alt = galleryImages[idx].alt;
    lightbox.classList.add('active');
    renderLightboxNav();
  }

  function renderLightboxNav() {
    lightboxNav.innerHTML = '';
    galleryImages.forEach(function (img, i) {
      var thumb = document.createElement('div');
      thumb.className = 'lightbox-thumb' + (i === currentLightboxIdx ? ' active' : '');
      thumb.innerHTML = '<img src="' + img.src + '" alt="' + img.alt + '">';
      thumb.addEventListener('click', function (e) {
        e.stopPropagation();
        openLightbox(i);
      });
      lightboxNav.appendChild(thumb);
    });
  }

  for (var gi = 0; gi < galleryItems.length; gi++) {
    (function (item, idx) {
      item.addEventListener('click', function (e) {
        e.stopPropagation();
        openLightbox(idx);
      });
    })(galleryItems[gi], gi);
  }

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) {
      lightbox.classList.remove('active');
    }
  });
  lightboxClose.addEventListener('click', function (e) {
    e.stopPropagation();
    lightbox.classList.remove('active');
  });
  lightboxImg.addEventListener('click', function (e) {
    e.stopPropagation();
  });

  // 灯箱左右切换
  lightboxPrev.addEventListener('click', function (e) {
    e.stopPropagation();
    var newIdx = (currentLightboxIdx - 1 + galleryImages.length) % galleryImages.length;
    openLightbox(newIdx);
  });
  lightboxNext.addEventListener('click', function (e) {
    e.stopPropagation();
    var newIdx = (currentLightboxIdx + 1) % galleryImages.length;
    openLightbox(newIdx);
  });

  // 灯箱触摸滑动切换
  var lbTouchStartX = 0;
  lightbox.addEventListener('touchstart', function (e) {
    lbTouchStartX = e.touches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - lbTouchStartX;
    if (Math.abs(dx) > 50) {
      if (dx < 0) {
        openLightbox((currentLightboxIdx + 1) % galleryImages.length);
      } else {
        openLightbox((currentLightboxIdx - 1 + galleryImages.length) % galleryImages.length);
      }
    }
  }, { passive: true });

  // ====== 6. 主页面左右滑动导航 ======
  var touchStartX = 0;
  var touchStartY = 0;
  wrapper.addEventListener('touchstart', function (e) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  wrapper.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - touchStartX;
    var dy = e.changedTouches[0].clientY - touchStartY;
    // 仅当水平滑动超过垂直滑动时，且滑动距离超过50px时触发
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      var offsets = getSceneOffsets();
      var currentSceneIdx = 0;
      var scrollLeft = wrapper.scrollLeft;
      for (var i = offsets.length - 1; i >= 0; i--) {
        if (scrollLeft >= offsets[i] - window.innerWidth * 0.3) {
          currentSceneIdx = i;
          break;
        }
      }
      if (dx > 0) {
        // 右滑，上一个场景
        if (currentSceneIdx > 0 && offsets[currentSceneIdx - 1] !== undefined) {
          wrapper.scrollTo({ left: offsets[currentSceneIdx - 1], behavior: 'smooth' });
        }
      } else {
        // 左滑，下一个场景
        if (currentSceneIdx < offsets.length - 1 && offsets[currentSceneIdx + 1] !== undefined) {
          wrapper.scrollTo({ left: offsets[currentSceneIdx + 1], behavior: 'smooth' });
        }
      }
    }
  }, { passive: true });

  // ====== 7. 领养测验小游戏 ======
  var quizData = [
    {
      q: '你平时的生活节奏是怎样的？',
      opts: [
        { text: 'A. 朝九晚五，作息规律', score: { cat: 1, dog: 2 } },
        { text: 'B. 自由职业，时间灵活', score: { cat: 2, dog: 2 } },
        { text: 'C. 经常加班，回家较晚', score: { cat: 2, dog: 0 } },
        { text: 'D. 居家办公，几乎不出门', score: { cat: 2, dog: 1 } }
      ]
    },
    {
      q: '你住的地方空间大吗？',
      opts: [
        { text: 'A. 大房子/有院子', score: { cat: 1, dog: 2 } },
        { text: 'B. 普通两居室', score: { cat: 2, dog: 1 } },
        { text: 'C. 小单间/合租', score: { cat: 2, dog: 0 } },
        { text: 'D. 不确定，可能会搬家', score: { cat: 1, dog: 0 } }
      ]
    },
    {
      q: '你喜欢什么样的互动方式？',
      opts: [
        { text: 'A. 一起出门跑步、散步', score: { cat: 0, dog: 2 } },
        { text: 'B. 安静地待在一起就好', score: { cat: 2, dog: 0 } },
        { text: 'C. 玩逗猫棒、扔球等游戏', score: { cat: 1, dog: 1 } },
        { text: 'D. 拍照发朋友圈', score: { cat: 2, dog: 1 } }
      ]
    },
    {
      q: '你能接受的"麻烦程度"是？',
      opts: [
        { text: 'A. 每天遛弯、洗澡、训练都没问题', score: { cat: 0, dog: 2 } },
        { text: 'B. 基本护理可以，太复杂的不行', score: { cat: 2, dog: 1 } },
        { text: 'C. 越省心越好', score: { cat: 2, dog: 0 } },
        { text: 'D. 愿意学习，慢慢来', score: { cat: 1, dog: 1 } }
      ]
    },
    {
      q: '你最看重宠物的哪个特质？',
      opts: [
        { text: 'A. 忠诚、热情、黏人', score: { cat: 0, dog: 2 } },
        { text: 'B. 独立、优雅、有个性', score: { cat: 2, dog: 0 } },
        { text: 'C. 聪明、好训练', score: { cat: 1, dog: 2 } },
        { text: 'D. 可爱就行！', score: { cat: 1, dog: 1 } }
      ]
    }
  ];

  var quizIdx = 0;
  var quizScore = { cat: 0, dog: 0 };

  var quizQuestion = document.getElementById('quiz-question');
  var quizOptions = document.getElementById('quiz-options');
  var quizProgressBarEl = document.getElementById('quiz-progress-bar');
  var quizBody = document.getElementById('quiz-body');
  var quizResult = document.getElementById('quiz-result');

  function renderQuiz() {
    if (quizIdx >= quizData.length) {
      showQuizResult();
      return;
    }
    var data = quizData[quizIdx];
    quizQuestion.textContent = data.q;
    quizOptions.innerHTML = '';
    quizProgressBarEl.style.width = ((quizIdx / quizData.length) * 100) + '%';

    data.opts.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.className = 'quiz-option';
      btn.textContent = opt.text;
      btn.addEventListener('click', function () {
        // 选中效果
        var allOpts = document.querySelectorAll('.quiz-option');
        for (var k = 0; k < allOpts.length; k++) allOpts[k].classList.remove('selected');
        this.classList.add('selected');
        // 累加分数
        quizScore.cat += opt.score.cat;
        quizScore.dog += opt.score.dog;
        // 延迟进入下一题
        setTimeout(function () {
          quizIdx++;
          renderQuiz();
        }, 400);
      });
      quizOptions.appendChild(btn);
    });
  }

  function showQuizResult() {
    quizBody.style.display = 'none';
    quizResult.classList.add('active');
    quizProgressBarEl.style.width = '100%';

    var badge = document.getElementById('quiz-badge');
    var title = document.getElementById('result-title');
    var desc = document.getElementById('result-desc');

    if (quizScore.cat > quizScore.dog) {
      badge.textContent = '🐱';
      title.textContent = '你是天生的「猫奴」！';
      desc.textContent = '你喜欢安静、独立的生活方式，猫咪是你的完美伴侣。它们优雅、神秘，不需要太多打扰，却会在你需要的时候默默陪在身边。推荐你考虑领养一只成年猫——它们性格稳定，更容易适应新环境。';
    } else if (quizScore.dog > quizScore.cat) {
      badge.textContent = '🐶';
      title.textContent = '你是热情的「狗爸/狗妈」！';
      desc.textContent = '你充满活力，喜欢户外活动和热情的互动。狗狗是你最忠实的伙伴！它们会每天在门口等你回家，陪你跑步、散步、探索世界。推荐你考虑领养一只中型犬——它们精力充沛又容易训练。';
    } else {
      badge.textContent = '🐾';
      title.textContent = '你是「全能铲屎官」！';
      desc.textContent = '猫猫狗狗你都爱！你有足够的耐心和爱心，无论是高冷的猫主子还是热情的狗子，都能和你相处融洽。建议你去当地的收容所看看，也许命中注定的那个小家伙正在等你。';
    }
  }

  document.getElementById('quiz-retry').addEventListener('click', function () {
    quizIdx = 0;
    quizScore = { cat: 0, dog: 0 };
    quizBody.style.display = 'block';
    quizResult.classList.remove('active');
    renderQuiz();
  });

  document.getElementById('quiz-share').addEventListener('click', function () {
    var text = '我在「与你同行」领养测验中获得了' +
      (quizScore.cat > quizScore.dog ? '「猫奴」' : quizScore.dog > quizScore.cat ? '「狗爸/狗妈」' : '「全能铲屎官」') +
      '称号！快来测测你适合养什么宠物吧～';
    if (navigator.share) {
      navigator.share({ title: '与你同行 · 领养测验', text: text }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        alert('分享文案已复制到剪贴板，快去粘贴给朋友吧！');
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  });

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    alert('分享文案已复制到剪贴板，快去粘贴给朋友吧！');
  }

  // 初始化测验
  renderQuiz();

  // ====== 8. 公益承诺徽章 ======
  var pledgeBtn = document.getElementById('pledge-btn');
  var pledgeModal = document.getElementById('pledge-modal');
  var pledgeClose = document.getElementById('pledge-close');

  pledgeBtn.addEventListener('click', function () {
    pledgeModal.classList.add('active');
  });
  pledgeClose.addEventListener('click', function () {
    pledgeModal.classList.remove('active');
  });
  pledgeModal.addEventListener('click', function (e) {
    if (e.target === pledgeModal) pledgeModal.classList.remove('active');
  });

  // ====== 9. 入场动画检测 ======
  var autoTimers = {};
  function checkVisibility() {
    var fadeEls = document.querySelectorAll('.fade-in-up, .fade-in-left');
    for (var f = 0; f < fadeEls.length; f++) {
      var rect = fadeEls[f].getBoundingClientRect();
      if (rect.left < window.innerWidth && rect.right > 0) {
        fadeEls[f].classList.add('visible');
      }
    }

    // 自动展示故事文本框（当场景进入视口时）
    for (var s = 0; s < scenes.length; s++) {
      var scene = scenes[s];
      var sceneRect = scene.getBoundingClientRect();
      var inView = sceneRect.left < window.innerWidth * 0.7 && sceneRect.right > window.innerWidth * 0.3;
      if (inView && scene.classList.contains('story-scene')) {
        var box = scene.querySelector('.story-text-box');
        var hint = scene.querySelector('.click-hint');
        if (box && !box.classList.contains('visible')) {
          var sceneId = scene.id;
          if (!autoTimers[sceneId]) {
            autoTimers[sceneId] = setTimeout((function (b, h) {
              return function () {
                if (h) h.classList.add('hidden');
                b.classList.add('visible');
              };
            })(box, hint), 2500);
          }
        }
      }
    }
  }

  // ====== 10. 背景音乐（Web Audio API 合成） ======
  var musicBtn = document.getElementById('music-btn');
  var bgMusic = null;
  var musicPlaying = false;

  function createBgMusic() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var masterGain = ctx.createGain();
      masterGain.gain.value = 0.12;
      masterGain.connect(ctx.destination);

      // 温暖的五声音阶旋律
      var melody = [
        { freq: 261.63, dur: 1.0 },  // C4
        { freq: 329.63, dur: 0.8 },  // E4
        { freq: 392.00, dur: 1.0 },  // G4
        { freq: 349.23, dur: 0.8 },  // F4
        { freq: 329.63, dur: 1.2 },  // E4
        { freq: 293.66, dur: 0.8 },  // D4
        { freq: 261.63, dur: 1.0 },  // C4
        { freq: 293.66, dur: 0.8 },  // D4
        { freq: 329.63, dur: 1.0 },  // E4
        { freq: 392.00, dur: 1.2 },  // G4
        { freq: 349.23, dur: 0.8 },  // F4
        { freq: 329.63, dur: 1.0 },  // E4
        { freq: 293.66, dur: 0.8 },  // D4
        { freq: 261.63, dur: 1.2 },  // C4
      ];
      var noteIdx = 0;

      function playNote() {
        if (!musicPlaying) return;
        var note = melody[noteIdx % melody.length];
        
        // 主旋律
        var osc = ctx.createOscillator();
        var noteGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = note.freq;
        noteGain.gain.setValueAtTime(0.25, ctx.currentTime);
        noteGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + note.dur * 0.9);
        osc.connect(noteGain);
        noteGain.connect(masterGain);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + note.dur);

        // 八度泛音（更柔和）
        var osc2 = ctx.createOscillator();
        var noteGain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.value = note.freq * 2;
        noteGain2.gain.setValueAtTime(0.08, ctx.currentTime);
        noteGain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + note.dur * 0.7);
        osc2.connect(noteGain2);
        noteGain2.connect(masterGain);
        osc2.start(ctx.currentTime);
        osc2.stop(ctx.currentTime + note.dur);

        noteIdx++;
        setTimeout(playNote, note.dur * 700);
      }

      return { ctx: ctx, play: playNote, stop: function () { musicPlaying = false; } };
    } catch (e) {
      return null;
    }
  }

  musicBtn.addEventListener('click', function () {
    if (!musicPlaying) {
      musicPlaying = true;
      musicBtn.classList.add('playing');
      if (!bgMusic) bgMusic = createBgMusic();
      if (bgMusic) {
        if (bgMusic.ctx.state === 'suspended') bgMusic.ctx.resume();
        bgMusic.play();
      }
    } else {
      musicPlaying = false;
      musicBtn.classList.remove('playing');
      if (bgMusic) bgMusic.stop();
    }
  });

  // ====== 11. 键盘导航（PC） ======
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      wrapper.scrollLeft += window.innerWidth * 0.3;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      wrapper.scrollLeft -= window.innerWidth * 0.3;
    } else if (e.key === 'Escape') {
      lightbox.classList.remove('active');
      pledgeModal.classList.remove('active');
    }
  });

  // ====== 12. 灯箱键盘导航 ======
  document.addEventListener('keydown', function (e) {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      openLightbox((currentLightboxIdx - 1 + galleryImages.length) % galleryImages.length);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      openLightbox((currentLightboxIdx + 1) % galleryImages.length);
    }
  });

  // ====== 13. 修复提示文字样式 - 确保 transition 正常工作 ======
  var styleEl = document.createElement('style');
  styleEl.textContent = '.click-hint { transition: opacity 0.3s ease, transform 0.3s ease !important; }' +
                        '.click-hint.hidden { opacity: 0 !important; pointer-events: none !important; transform: translate(-50%,-50%) scale(0.9) !important; }';
  document.head.appendChild(styleEl);

  // ====== 初始化 ======
  updateProgress();
  updateNavDots();
  setTimeout(checkVisibility, 500);

  // 窗口大小变化时重新计算
  window.addEventListener('resize', function () {
    updateProgress();
    updateNavDots();
  });

})();
