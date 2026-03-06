path = r'frontend\src\pages\TimelinePage.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

old = "className={`edit-image-item${draggingIndex === idx ? ' dragging' : ''}`}"
new = "className={`edit-image-item${draggingIndex === idx ? ' dragging' : dragOverIndex === idx ? ' drag-over' : ''}`}"
count = content.count(old)
print(f"Found {count} occurrences of className pattern")
content = content.replace(old, new)

old2 = "onDragOver={(e) => handleImageDragOver(e, idx)}\n                                             onDrop={(e) => handleImageDrop(e, idx)}"
new2 = "onDragOver={(e) => handleImageDragOver(e, idx)}\n                                             onDragLeave={handleImageDragLeave}\n                                             onDrop={(e) => handleImageDrop(e, idx)}"
count2 = content.count(old2)
print(f"Found {count2} occurrences of onDragOver pattern")
content = content.replace(old2, new2)

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Done!")
