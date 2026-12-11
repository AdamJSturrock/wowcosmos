// Keep the same appearance when a comparison changes sides or is shared.
export function modelAppearance(resolved) {
  return {
    variantIndex: resolved?.activeModelIndex ?? 0,
    tintIndex: resolved?.activeTintIndex ?? 0,
    wieldMode: resolved?.activeWieldMode || null,
  };
}

export function readCompareAppearance(params) {
  const index = key => Math.max(0, Number.parseInt(params.get(key), 10) || 0);
  return {
    variantIndex: index('cvariant'),
    tintIndex: index('ctint'),
    wieldMode: params.get('cwield') || null,
  };
}

export function writeComparison(params, state) {
  for (const key of ['compare', 'cscale', 'chsrc', 'cvariant', 'ctint', 'cwield']) {
    params.delete(key);
  }
  if (!state.compareItem?.param) return;
  params.set('compare', state.compareItem.param);
  const { variantIndex, tintIndex, wieldMode } = modelAppearance(state.compareResolved);
  if (variantIndex) params.set('cvariant', String(variantIndex));
  if (tintIndex) params.set('ctint', String(tintIndex));
  if (wieldMode) params.set('cwield', wieldMode);
  if (state.compareScaleMode && state.compareScaleMode !== 'auto') {
    params.set('cscale', state.compareScaleMode);
  }
  if (state.compareHeightSource && state.compareHeightSource !== 'encounter') {
    params.set('chsrc', state.compareHeightSource);
  }
}
