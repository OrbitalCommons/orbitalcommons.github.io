// Click-to-load YouTube embed: nothing is fetched from YouTube until the visitor presses play.
// Without JavaScript the link opens the video on YouTube.
for (const link of document.querySelectorAll('a.sz-video[data-youtube]')) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.className = 'sz-video';
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1&rel=0`;
    frame.title = 'StratumZero launch video';
    frame.width = 1280;
    frame.height = 720;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    link.replaceWith(frame);
    frame.focus();
  });
}
