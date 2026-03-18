package com.backend.global.storage;

import com.backend.global.config.FileStorageProperties;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ImageStorageService {

    private final FileStorageProperties fileStorageProperties;

    public List<String> store(Long meetingId, Long postId, List<MultipartFile> images) {
        if (images == null || images.isEmpty()) {
            return List.of();
        }
        if (images.size() > 10) {
            throw new BusinessException(ErrorCode.IMAGE_LIMIT_EXCEEDED);
        }

        Path targetDirectory = resolveDirectory(meetingId, postId);
        try {
            Files.createDirectories(targetDirectory);
        } catch (IOException e) {
            throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED, "이미지 저장 폴더 생성에 실패했습니다.");
        }

        List<String> urls = new ArrayList<>();
        for (MultipartFile image : images) {
            if (image == null || image.isEmpty()) {
                continue;
            }
            validate(image);
            String extension = extractExtension(image.getOriginalFilename());
            String storedName = UUID.randomUUID() + "." + extension;
            try {
                Files.copy(image.getInputStream(), targetDirectory.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED, "이미지 저장 중 오류가 발생했습니다.");
            }
            urls.add("/api/v1/images/" + meetingId + "/" + postId + "/" + storedName);
        }
        return urls;
    }

    public void deleteAll(List<String> urls) {
        if (urls == null) {
            return;
        }
        for (String url : urls) {
            if (url == null || url.isBlank()) {
                continue;
            }
            String relative = url.replaceFirst("^/api/v1/images/", "");
            Path filePath = Path.of(fileStorageProperties.imageDir()).resolve(relative);
            try {
                Files.deleteIfExists(filePath);
            } catch (IOException ignored) {
                // 파일 삭제 실패는 후속 흐름을 막지 않는다.
            }
        }
    }

    private void validate(MultipartFile image) {
        String extension = extractExtension(image.getOriginalFilename());
        if (!fileStorageProperties.allowedExtensions().contains(extension)) {
            throw new BusinessException(ErrorCode.INVALID_FILE_EXTENSION);
        }
        if (image.getSize() > fileStorageProperties.maxFileSize()) {
            throw new BusinessException(ErrorCode.FILE_SIZE_EXCEEDED);
        }
    }

    private String extractExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            throw new BusinessException(ErrorCode.INVALID_FILE_EXTENSION);
        }
        return fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    }

    private Path resolveDirectory(Long meetingId, Long postId) {
        return Path.of(fileStorageProperties.imageDir(), String.valueOf(meetingId), String.valueOf(postId));
    }
}
