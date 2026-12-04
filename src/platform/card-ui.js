import { prepareArtwork, renderCard } from './image-export.js';
import { createCardLink, readCardLink } from './card-link.js';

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
  let previewFrame = 0;
  let openCount = 0;

  function cardDetails() {
    return { ...scene, ratio: ratio.value, to: to.value.trim(), from: from.value.trim() };
  }

  function setStatus(message = '') {
    status.textContent = message;
    status.hidden = !message;
  }

  function updatePreview() {
    share.textContent = '分享链接';
    copiedLink.hidden = true;
    if (!scene) return;
    cancelAnimationFrame(previewFrame);
    previewFrame = requestAnimationFrame(() => {
      if (result.open && scene) preview.src = renderCard(cardDetails(), 800).toDataURL('image/png');
    });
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
    result.showModal();
    try {
      await prepareArtwork(nextScene);
      if (!result.open || request !== openCount) return;
      scene = nextScene;
      preview.hidden = false;
      save.disabled = share.disabled = false;
      setStatus();
      updatePreview();
    } catch {
      if (result.open && request === openCount) setStatus('有素材没加载成功，请刷新网页后再试。');
    }
  };
  find('close').onclick = () => result.close();
  for (const field of [ratio, to, from]) {
    field.addEventListener('input', () => {
      if (scene) setStatus();
      updatePreview();
    });
  }

  const saveDialog = find('savePictureDialog');
  save.onclick = () => {
    find('savePictureImage').src = renderCard(cardDetails()).toDataURL('image/png');
    saveDialog.showModal();
  };
  find('closeSavePicture').onclick = () => saveDialog.close();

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
    try {
      await navigator.clipboard.writeText(link);
      share.textContent = '已复制';
      setStatus('把链接发给朋友，她就能在网页里打开贺卡。');
    } catch {
      copiedLink.value = link;
      copiedLink.hidden = false;
      copiedLink.select();
      setStatus('请复制下方的贺卡链接。');
    }
  };

  setupIncomingCard();
}

function setupIncomingCard() {
  const dialog = find('shareCard');
  const envelope = find('openShareCard');
  const fold = envelope.querySelector('.envelope-fold');
  const status = find('greetingStatus');
  const image = find('sharedCardImage');
  const title = find('greetingTitle');
  let incoming = null;

  async function showIncoming() {
    if (!new URLSearchParams(location.hash.slice(1)).has('card')) return;
    const sourceHash = location.hash;
    incoming = null;
    image.hidden = true;
    envelope.hidden = false;
    envelope.disabled = true;
    envelope.classList.remove('is-opening');
    title.textContent = '你收到了一张圣诞贺卡';
    status.textContent = '正在准备贺卡…';
    if (!dialog.open) dialog.showModal();
    try {
      const card = readCardLink(sourceHash);
      if (!card) throw new Error('Empty card');
      await prepareArtwork(card);
      if (!dialog.open || sourceHash !== location.hash) return;
      incoming = renderCard(card, 1200).toDataURL('image/png');
      status.textContent = '点击信封打开贺卡。';
      envelope.disabled = false;
      envelope.focus();
    } catch {
      if (!dialog.open || sourceHash !== location.hash) return;
      envelope.hidden = true;
      status.textContent = '这张贺卡没能打开。关掉窗口后可以开始装饰自己的树。';
    }
  }

  envelope.onclick = async () => {
    if (!incoming) return;
    const artwork = incoming;
    envelope.disabled = true;
    envelope.classList.add('is-opening');
    await Promise.allSettled(fold.getAnimations().map(animation => animation.finished));
    if (!dialog.open || artwork !== incoming) return;
    envelope.hidden = true;
    title.textContent = '送给你的圣诞贺卡';
    image.src = artwork;
    image.hidden = false;
    status.textContent = '关掉贺卡，就能装饰自己的圣诞树。';
    find('closeShareCard').focus();
  };
  find('closeShareCard').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    incoming = null;
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(history.state, '', url);
    find('finish').focus();
  });
  window.addEventListener('hashchange', showIncoming);
  showIncoming();
}
