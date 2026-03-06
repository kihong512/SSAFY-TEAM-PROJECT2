path = r'frontend\src\pages\TimelinePage.css'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

old = ".drag-handle-indicator {"
new = ".edit-image-item.drag-over {\n    opacity: 0.4;\n    transform: scale(0.96);\n}\n\n.drag-handle-indicator {"
count = content.count(old)
print(f"Found {count} occurrences")
content = content.replace(old, new, 1)
with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done!")
