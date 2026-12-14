// 好几个模块都会改的共享运行状态（画布大小、当前时间、是否需要重画、正在拖什么……）
// 旧版里是散落的顶层变量，拆模块后集中放在这里
export const RT: Record<string, any> = {};
// 包含：DPR, FLOOR, H, KX, KY, OX, OY, PXS, T, W, WIN_R, alKind, dirty, dockR, dockS, dragOff, dragging, drawing, fw, grainPat, hov, hovT, last, lastHit, safeFromApp, scaleSave, sm, smBox, spawnAcc, winOrder
