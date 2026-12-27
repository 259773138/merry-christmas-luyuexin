# 🎄 圣诞祝福 · 致吕月欣

一个暖色系、渐变、流畅动画的圣诞祝福网站。

## 页面流程
1. **桌面信封**：信封斜放在暖光桌面，缓慢淡入并轻轻浮动；点击信封 → 封口翻开、信纸浮现，显示 `To: 吕月欣 …`。
2. **奶蛙圣诞树**：你上传的奶蛙圣诞树置于暖光辉框中，飘雪 + 暖色光斑，配专属祝福。

## 本地预览
```bash
cd christmas-site
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 如何自定义（都在易找的位置）
- **改信纸文字**：编辑 `index.html` 中 `class="letter__body"` 里的内容（含 `To: 吕月欣`）。
- **改圣诞树祝福**：编辑 `index.html` 中 `class="tree-to"` / `class="tree-wish"`。
- **换图片**：替换 `assets/tree.png`（建议竖图，已用你提供的奶蛙圣诞树）。
- **改配色**：编辑 `css/style.css` 顶部 `:root` 变量（奶油白/蜜桃/暖金/焦糖棕）。

## 部署
已通过 GitHub Pages 部署，仓库 `merry-christmas-luyuexin`。
推送更新即可（main 分支即生效，Pages 约 1 分钟刷新）：
```bash
git add -A && git commit -m "update" && git push
```
