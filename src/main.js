/**
 * L'ÉLIXIR CITRON — AGENCY-GRADE PARALLAX CANVAS ENGINE
 * 
 * Features:
 * - 150-frame upfront image preloading with styled progress bar
 * - High-DPI responsive canvas frame renderer with cover-fit math
 * - Smooth lerped scroll interpolation for 60fps frame scrubbing
 * - Dynamic frame-to-chapter narrative mapping
 * - Floating nutrient pill badges with animated SVG connector lines
 * - Magnetic button hover micro-interactions
 */

// Total frames extracted from product video
const TOTAL_FRAMES = 150;
const frameImages = [];
let loadedFramesCount = 0;

// Scroll & Lerp State
let targetScrollProgress = 0;
let currentScrollProgress = 0;
const LERP_FACTOR = 0.08; // Smooth non-linear easing factor for scroll scrubbing

// Canvas State
let canvas, ctx;
let canvasWidth = 0;
let canvasHeight = 0;
let currentDrawnFrameIndex = -1;

// Mapped Chapter Frame Ranges
const CHAPTER_RANGES = [
  { id: '1', start: 1, end: 23, title: 'Hero / Squeeze' },
  { id: '2', start: 24, end: 53, title: 'Falling Drop & Nutrients' },
  { id: '3', start: 54, end: 75, title: 'Drops Into Bottle' },
  { id: '4', start: 76, end: 101, title: 'Bottle Fills' },
  { id: '5', start: 102, end: 127, title: 'Cap & Product Reveal' },
  { id: '6', start: 128, end: 150, title: 'Splash Finale' }
];

// Nutrient Pill Configuration for Chapter II (Frames 24–53)
const NUTRIENT_PILLS = [
  { id: 'pill-vit-c', lineId: 'line-vit-c', startFrame: 24, endFrame: 53, targetX: 0.22, targetY: 0.25 },
  { id: 'pill-potassium', lineId: 'line-potassium', startFrame: 27, endFrame: 53, targetX: 0.78, targetY: 0.23 },
  { id: 'pill-folate', lineId: 'line-folate', startFrame: 31, endFrame: 53, targetX: 0.20, targetY: 0.55 },
  { id: 'pill-vit-b6', lineId: 'line-vit-b6', startFrame: 35, endFrame: 53, targetX: 0.80, targetY: 0.53 },
  { id: 'pill-flavonoids', lineId: 'line-flavonoids', startFrame: 39, endFrame: 53, targetX: 0.50, targetY: 0.80 }
];

// DOM Elements
let preloader, loaderBar, loaderPercent, loaderStep;
let scrollSection, navbar;

// Initialize on DOM Content Loaded
document.addEventListener('DOMContentLoaded', () => {
  initDOMElements();
  setupCanvas();
  preloadFrames();
  initMagneticButtons();
  initNewsletterForm();
  
  window.addEventListener('resize', handleResize);
  window.addEventListener('scroll', handleScroll, { passive: true });
});

/* --------------------------------------------------------------------------
   1. DOM & CANVAS INITIALIZATION
   -------------------------------------------------------------------------- */
function initDOMElements() {
  preloader = document.getElementById('preloader');
  loaderBar = document.getElementById('loader-bar');
  loaderPercent = document.getElementById('loader-percent');
  loaderStep = document.getElementById('loader-step');
  
  canvas = document.getElementById('hero-canvas');
  ctx = canvas.getContext('2d');
  
  scrollSection = document.getElementById('scroll-sequence');
  navbar = document.getElementById('navbar');
}

function setupCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;
  
  canvas.width = canvasWidth * dpr;
  canvas.height = canvasHeight * dpr;
  
  ctx.scale(dpr, dpr);
}

function handleResize() {
  setupCanvas();
  // Force redraw of current frame
  if (frameImages.length > 0 && currentDrawnFrameIndex >= 0) {
    drawFrame(currentDrawnFrameIndex);
  }
}

/* --------------------------------------------------------------------------
   2. IMAGE PRELOADER (150 FRAMES)
   -------------------------------------------------------------------------- */
function preloadFrames() {
  const loadingStepsText = [
    "INITIALIZING BOTANICAL ENGINE...",
    "PRELOADING HARVEST FRAMES...",
    "CALIBRATING COLD-PRESS RESOLUTION...",
    "FINALIZING FLUID DYNAMICS..."
  ];

  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    const img = new Image();
    // Format frame number with 4-digit zero padding: frame_0001.jpg -> frame_0150.jpg
    const frameNum = String(i).padStart(4, '0');
    
    // PLACEHOLDER NOTE: Frames loaded directly from /frames/ folder in project workspace
    img.src = `/frames/frame_${frameNum}.jpg`;

    img.onload = () => {
      loadedFramesCount++;
      frameImages[i - 1] = img;
      
      const percent = Math.floor((loadedFramesCount / TOTAL_FRAMES) * 100);
      loaderBar.style.width = `${percent}%`;
      loaderPercent.textContent = `${percent}%`;
      
      const stepIndex = Math.min(Math.floor((percent / 100) * loadingStepsText.length), loadingStepsText.length - 1);
      loaderStep.textContent = loadingStepsText[stepIndex];

      if (loadedFramesCount === TOTAL_FRAMES) {
        onPreloadComplete();
      }
    };

    img.onerror = () => {
      console.warn(`[Preloader] Frame ${i} failed to load. Using fallback.`);
      loadedFramesCount++;
      if (loadedFramesCount === TOTAL_FRAMES) {
        onPreloadComplete();
      }
    };
  }
}

function onPreloadComplete() {
  setTimeout(() => {
    preloader.classList.add('fade-out');
    document.body.classList.remove('loading-state');
    
    // Draw initial hero frame (Frame 1)
    drawFrame(0);
    
    // Start smooth animation loop
    requestAnimationFrame(renderLoop);
  }, 400);
}

/* --------------------------------------------------------------------------
   3. SCROLL SCRUBBING & LERP RENDER LOOP
   -------------------------------------------------------------------------- */
function handleScroll() {
  if (!scrollSection) return;
  
  const rect = scrollSection.getBoundingClientRect();
  const totalScrollableDistance = rect.height - window.innerHeight;
  
  if (totalScrollableDistance <= 0) return;
  
  // Calculate progress 0 to 1 inside pinned scroll sequence
  const scrolledDistance = -rect.top;
  let rawProgress = scrolledDistance / totalScrollableDistance;
  targetScrollProgress = Math.max(0, Math.min(1, rawProgress));
  
  // Navbar blur toggle
  if (window.scrollY > 80) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
}

function renderLoop() {
  // Smooth non-linear lerp easing
  currentScrollProgress += (targetScrollProgress - currentScrollProgress) * LERP_FACTOR;
  
  // Map progress (0..1) to frame index (0..149)
  const targetFrame = Math.min(
    TOTAL_FRAMES - 1,
    Math.max(0, Math.floor(currentScrollProgress * (TOTAL_FRAMES - 1)))
  );

  // Draw to canvas if frame index changed
  if (targetFrame !== currentDrawnFrameIndex) {
    drawFrame(targetFrame);
  }

  // Update chapter text overlays and nutrient pills synced to frame index
  updateNarrativeOverlays(targetFrame + 1);

  requestAnimationFrame(renderLoop);
}

/* --------------------------------------------------------------------------
   4. CANVAS COVER FIT DRAWING
   -------------------------------------------------------------------------- */
function drawFrame(index) {
  const img = frameImages[index];
  if (!img || !img.complete) return;
  
  currentDrawnFrameIndex = index;
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  // Calculate cover aspect ratio fit (maintain proportion centered)
  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;
  
  let drawW, drawH, drawX, drawY;

  if (canvasRatio > imgRatio) {
    drawW = canvasWidth;
    drawH = canvasWidth / imgRatio;
    drawX = 0;
    drawY = (canvasHeight - drawH) / 2;
  } else {
    drawH = canvasHeight;
    drawW = canvasHeight * imgRatio;
    drawX = (canvasWidth - drawW) / 2;
    drawY = 0;
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

/* --------------------------------------------------------------------------
   5. NARRATIVE CHAPTERS & NUTRIENT LABELS LOGIC
   -------------------------------------------------------------------------- */
function updateNarrativeOverlays(frameIndex) {
  // 1. CHAPTER OVERLAYS
  CHAPTER_RANGES.forEach(ch => {
    const el = document.getElementById(`chapter-${ch.id}`);
    if (el) {
      if (frameIndex >= ch.start && frameIndex <= ch.end) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    }
  });

  // 2. NUTRIENT PILLS & CONNECTORS (Frames 24–53)
  const centerDropletX = canvasWidth * 0.5;
  const centerDropletY = canvasHeight * 0.45;

  NUTRIENT_PILLS.forEach(pill => {
    const pillEl = document.getElementById(pill.id);
    const lineEl = document.getElementById(pill.lineId);

    if (frameIndex >= pill.startFrame && frameIndex <= pill.endFrame) {
      if (pillEl) pillEl.classList.add('active');
      if (lineEl) {
        lineEl.classList.add('active');
        
        // Draw connector SVG path from droplet center to pill target
        if (pillEl) {
          const rect = pillEl.getBoundingClientRect();
          const pillCenterX = rect.left + rect.width / 2;
          const pillCenterY = rect.top + rect.height / 2;
          
          lineEl.setAttribute(
            'd',
            `M ${centerDropletX},${centerDropletY} Q ${(centerDropletX + pillCenterX)/2},${centerDropletY - 40} ${pillCenterX},${pillCenterY}`
          );
        }
      }
    } else {
      if (pillEl) pillEl.classList.remove('active');
      if (lineEl) lineEl.classList.remove('active');
    }
  });
}

/* --------------------------------------------------------------------------
   6. MICRO-INTERACTIONS (MAGNETIC BUTTONS & FORMS)
   -------------------------------------------------------------------------- */
function initMagneticButtons() {
  const magneticBtns = document.querySelectorAll('.magnetic-btn');

  magneticBtns.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      // Magnetic pull factor (0.35)
      btn.style.transform = `translate(${x * 0.35}px, ${y * 0.35}px)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = `translate(0px, 0px)`;
    });
  });
}

function initNewsletterForm() {
  const form = document.getElementById('newsletter-form');
  const successMsg = document.getElementById('form-success');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('email-input');
      
      if (emailInput && emailInput.value) {
        form.style.display = 'none';
        if (successMsg) successMsg.style.display = 'block';
      }
    });
  }
}
