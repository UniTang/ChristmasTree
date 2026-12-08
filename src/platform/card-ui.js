import { imageForSaving, prepareArtwork, renderCard } from './image-export.js?v=mobile3';
import { createCardLink, getCardToken, readCardLink } from './card-link.js?v=mobile3';
import { closeDialog, isDialogOpen, showDialog } from './dialog.js?v=mobile2';

const find = id => document.getElementById(id);

export function setupCards(getScene) {
  const result = find('result');
  const ratio = find('exportRatio');
  const to = find('cardTo');
  const from = find('cardFrom');
  const preview = find('preview');
  const save = find('savePicture');
  const share = find('shareLink');
  const status = find('cardStatus');
  const copiedLink = find('copiedLink');
  let scene = null;
  let previewTimer = 0;
  let openCount = 0;

  function cardDetails() {
    return { ...scene, ratio: ratio.value, to: to.value.trim(), from: from.value.trim() };
  }

  function setStatus(message = '') {
    status.textContent = message;
    status.hidden = !message;
  }

  function updatePreview(delay = 0) {
    share.textContent = '分享链接';
    copiedLink.hidden = true;
    if (!scene) return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      if (isDialogOpen(result) && scene) renderCard(cardDetails(), 640, preview);
    }, delay);
  }

  find('finish').onclick = async () => {
    const nextScene = getScene();
    if (!nextScene.width || !nextScene.height) return;
    const request = ++openCount;
    scene = null;
    preview.hidden = true;
    copiedLink.hidden = true;
    save.disabled = share.disabled = true;
    share.textContent = '分享链接';
    setStatus('正在准备作品…');
    showDialog(result);
    try {
      const missing = await prepareArtwork(nextScene);
      if (missing.length) throw new Error('Some artwork is unavailable');
      if (!isDialogOpen(result) || request !== openCount) return;
      scene = nextScene;
      preview.hidden = false;
      save.disabled = share.disabled = false;
      setStatus();
      updatePreview();
    } catch {
      if (isDialogOpen(result) && request === openCount) setStatus('有素材没加载成功。关掉窗口，再点一次完成作品即可重试。');
    }
  };
  find('close').onclick = () => closeDialog(result);
  for (const field of [ratio, to, from]) {
    field.addEventListener('input', () => {
      if (scene) setStatus();
      updatePreview(120);
    });
  }

  const saveDialog = find('savePictureDialog');
  const saveStatus = find('savePictureStatus');
  const saveImage = find('savePictureImage');
  let saveRequest = 0;
  save.onclick = async () => {
    const details = cardDetails();
    const request = ++saveRequest;
    saveImage.hidden = true;
    saveStatus.textContent = '正在生成图片…';
    showDialog(saveDialog);
    // Let the browser paint the dialog before rendering the large export.
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
    if (!isDialogOpen(saveDialog) || request !== saveRequest) return;
    try {
      const source = await imageForSaving(renderCard(details));
      if (!isDialogOpen(saveDialog) || request !== saveRequest) return;
      saveImage.src = source;
      saveImage.hidden = false;
      saveStatus.textContent = '手机长按图片保存，电脑可右键保存。';
    } catch {
      if (isDialogOpen(saveDialog) && request === saveRequest) {
        saveStatus.textContent = '生成失败。关掉窗口后，可以再点一次保存图片。';
      }
    }
  };
  find('closeSavePicture').onclick = () => closeDialog(saveDialog);

  share.onclick = async () => {
    if (location.protocol !== 'https:' && location.protocol !== 'http:') {
      setStatus('请从上线后的游戏网页生成分享链接。');
      return;
    }
    setStatus();
    let link;
    try {
      link = createCardLink(cardDetails());
    } catch (error) {
      setStatus(error.message);
      return;
    }
    const inWeChat = /MicroMessenger/i.test(navigator.userAgent);
    let copied = false;
    if (inWeChat || !navigator.clipboard?.writeText) {
      copiedLink.value = link;
      copiedLink.hidden = false;
      copiedLink.focus();
      copiedLink.select();
      copiedLink.setSelectionRange(0, link.length);
      try { copied = document.execCommand('copy'); } catch { /* The selected field is still available. */ }
    } else {
      try {
        await navigator.clipboard.writeText(link);
        copied = true;
      } catch { /* Show the link for manual copying. */ }
    }
    if (copied) {
      copiedLink.hidden = true;
      share.textContent = '已复制';
      setStatus(new URL(link).hash ? '链接较长，微信打不开时可用手机浏览器打开，或直接分享图片。' : '把链接发给朋友，就能在网页里打开贺卡。');
    } else {
      copiedLink.value = link;
      copiedLink.hidden = false;
      copiedLink.select();
      setStatus('请长按下方链接并复制。');
    }
  };

  setupIncomingCard();
}

function setupIncomingCard() {
  const dialog = find('shareCard');
  const envelope = find('openShareCard');
  const fold = envelope.querySelector('.envelope-fold');
  const status = find('greetingStatus');
  const artwork = find('sharedCardImage');
  const title = find('greetingTitle');
  const retry = find('retryShareCard');
  let incoming = null;
  let pendingArtwork = null;
  let incomingRequest = 0;

  function showIncoming() {
    const url = new URL(location.href);
    const token = getCardToken(url);
    if (!token) return;
    incomingRequest += 1;
    incoming = null;
    pendingArtwork = null;
    retry.hidden = true;
    artwork.hidden = true;
    envelope.hidden = false;
    envelope.disabled = true;
    envelope.classList.remove('is-opening');
    title.textContent = '你收到了一张圣诞贺卡';
    status.textContent = '正在准备贺卡…';
    showDialog(dialog);
    try {
      incoming = readCardLink(url);
      if (!incoming) throw new Error('Empty card');
      pendingArtwork = prepareArtwork(incoming);
      status.textContent = '点击信封打开贺卡。';
      envelope.disabled = false;
      envelope.focus({ preventScroll: true });
    } catch {
      envelope.hidden = true;
      status.textContent = '贺卡链接不完整，请让朋友重新复制分享链接。关掉窗口后可以开始装饰自己的树。';
    }
  }

  async function completeArtwork(card, request, loading) {
    const stillOpen = () => isDialogOpen(dialog) && request === incomingRequest;
    try {
      const missing = await loading;
      if (!stillOpen()) return;
      renderCard(card, 768, artwork);
      status.textContent = missing.length
        ? '部分原图暂时没加载好，可以再试一次。'
        : '关掉贺卡，就能装饰自己的圣诞树。';
      retry.hidden = missing.length === 0;
    } catch {
      if (!stillOpen()) return;
      status.textContent = '贺卡图片暂时无法显示，可以再试一次。';
      retry.hidden = false;
    }
  }

  retry.onclick = () => {
    if (!incoming) return;
    retry.hidden = true;
    status.textContent = '正在重新加载贺卡原图…';
    completeArtwork(incoming, incomingRequest, prepareArtwork(incoming));
  };

  envelope.onclick = async () => {
    if (!incoming) return;
    const request = incomingRequest;
    const card = incoming;
    envelope.disabled = true;
    envelope.classList.add('is-opening');
    status.textContent = '正在打开贺卡…';
    const animation = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? Promise.resolve()
      : new Promise(resolve => {
        const end = () => {
          clearTimeout(timer);
          fold.removeEventListener('animationend', end);
          resolve();
        };
        const timer = setTimeout(end, 520);
        fold.addEventListener('animationend', end, { once: true });
      });
    const loading = pendingArtwork ?? prepareArtwork(card);
    await animation;
    if (!isDialogOpen(dialog) || request !== incomingRequest) return;
    try {
      renderCard(card, 768, artwork);
      envelope.hidden = true;
      title.textContent = '送给你的圣诞贺卡';
      artwork.hidden = false;
      status.textContent = '正在补齐贺卡原图…';
      find('closeShareCard').focus();
      completeArtwork(card, request, loading);
    } catch {
      pendingArtwork = null;
      envelope.classList.remove('is-opening');
      envelope.disabled = false;
      status.textContent = '素材暂时没加载好。再点一下信封重试。';
    }
  };
  find('closeShareCard').onclick = () => closeDialog(dialog);
  dialog.addEventListener('close', () => {
    incomingRequest += 1;
    incoming = null;
    pendingArtwork = null;
    const url = new URL(location.href);
    url.searchParams.delete('card');
    if (new URLSearchParams(url.hash.slice(1)).has('card')) url.hash = '';
    history.replaceState(history.state, '', url);
    find('finish').focus();
  });
  window.addEventListener('hashchange', showIncoming);
  window.addEventListener('popstate', showIncoming);
  showIncoming();
}
