import React from 'react';
import Button from '../ui/Button';

const TimelineComposerModal = ({
    isOpen,
    editingPost,
    formState,
    imagePreviewUrls,
    placeSearch,
    onClose,
    onSubmit,
    onFieldChange,
    onImageChange,
    onPlaceSearchOpen,
    onPlaceSearchKeywordChange,
    onPlaceSearch,
    onPlaceSelect,
    onPlaceSearchClose,
}) => {
    if (!isOpen) {
        return null;
    }

    return (
        <div className="timeline-integration__modal-overlay" onClick={onClose}>
            <div className="timeline-integration__modal" onClick={(event) => event.stopPropagation()}>
                <div className="integration-card__header">
                    <div>
                        <h2 className="integration-card__title">
                            {editingPost ? '게시글 수정' : '게시글 작성'}
                        </h2>
                        <p className="integration-card__description">
                            새 사진을 선택하면 기존 사진이 새 파일 목록으로 교체됩니다.
                        </p>
                    </div>
                </div>

                <form className="integration-form" onSubmit={onSubmit}>
                    <div className="integration-form__row">
                        <label className="integration-field">
                            <span>제목</span>
                            <input
                                type="text"
                                value={formState.title}
                                onChange={(event) => onFieldChange('title', event.currentTarget.value)}
                                required
                            />
                        </label>

                        <label className="integration-field">
                            <span>사용 금액</span>
                            <input
                                type="number"
                                min="0"
                                value={formState.spentAmount}
                                onChange={(event) => onFieldChange('spentAmount', event.currentTarget.value)}
                                placeholder="선택 입력"
                            />
                        </label>
                    </div>

                    <div className="integration-form__row">
                        <label className="integration-field">
                            <span>날짜</span>
                            <input
                                type="date"
                                value={formState.date}
                                onChange={(event) => onFieldChange('date', event.currentTarget.value)}
                                required
                            />
                        </label>

                        <label className="integration-field">
                            <span>시간</span>
                            <input
                                type="time"
                                value={formState.time}
                                onChange={(event) => onFieldChange('time', event.currentTarget.value)}
                                required
                            />
                        </label>
                    </div>

                    <label className="integration-field">
                        <span>장소</span>
                        <div className="timeline-integration__address-row">
                            <input
                                type="text"
                                value={formState.roadAddress}
                                onChange={(event) => onFieldChange('roadAddress', event.currentTarget.value)}
                                placeholder="도로명 주소 또는 장소명을 입력해 주세요"
                                required
                            />
                            <Button type="button" variant="outline" onClick={onPlaceSearchOpen}>
                                장소 검색
                            </Button>
                        </div>
                    </label>

                    <label className="integration-field">
                        <span>지번 주소</span>
                        <input
                            type="text"
                            value={formState.address}
                            onChange={(event) => onFieldChange('address', event.currentTarget.value)}
                            placeholder="선택 입력"
                        />
                    </label>

                    <div className="integration-form__row">
                        <label className="integration-field">
                            <span>위도</span>
                            <input
                                type="number"
                                step="any"
                                value={formState.latitude}
                                onChange={(event) => onFieldChange('latitude', event.currentTarget.value)}
                                placeholder="선택 입력"
                            />
                        </label>

                        <label className="integration-field">
                            <span>경도</span>
                            <input
                                type="number"
                                step="any"
                                value={formState.longitude}
                                onChange={(event) => onFieldChange('longitude', event.currentTarget.value)}
                                placeholder="선택 입력"
                            />
                        </label>
                    </div>

                    <label className="integration-field">
                        <span>해시태그</span>
                        <input
                            type="text"
                            value={formState.hashtagsText}
                            onChange={(event) => onFieldChange('hashtagsText', event.currentTarget.value)}
                            placeholder="#여행 #카페 또는 콤마로 구분"
                        />
                    </label>

                    <label className="integration-field">
                        <span>상세 내용</span>
                        <textarea
                            value={formState.content}
                            onChange={(event) => onFieldChange('content', event.currentTarget.value)}
                            placeholder="게시글 내용을 입력해 주세요"
                        />
                    </label>

                    <label className="integration-field">
                        <span>사진 업로드</span>
                        <input type="file" accept="image/*" multiple onChange={onImageChange} />

                        {imagePreviewUrls.length > 0 && (
                            <div className="integration-image-grid">
                                {imagePreviewUrls.map((imageUrl) => (
                                    <img
                                        key={imageUrl}
                                        className="integration-image-thumb"
                                        src={imageUrl}
                                        alt="선택한 미리보기"
                                    />
                                ))}
                            </div>
                        )}
                    </label>

                    {editingPost?.images?.length > 0 && (
                        <div className="integration-field">
                            <span>현재 등록된 사진</span>
                            <div className="integration-image-grid">
                                {editingPost.images.map((imageUrl) => (
                                    <img
                                        key={imageUrl}
                                        className="integration-image-thumb"
                                        src={imageUrl}
                                        alt="기존 등록 사진"
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="integration-button-row">
                        <Button type="submit">{editingPost ? '수정 저장' : '게시글 등록'}</Button>
                        <Button type="button" variant="outline" onClick={onClose}>
                            취소
                        </Button>
                    </div>
                </form>

                {placeSearch.isOpen && (
                    <div className="timeline-integration__place-search">
                        <div className="integration-card__header">
                            <div>
                                <h3 className="integration-card__title">장소 검색</h3>
                                <p className="integration-card__description">
                                    카카오 장소 검색 결과를 주소와 좌표에 반영합니다.
                                </p>
                            </div>
                        </div>

                        <div className="timeline-integration__address-row">
                            <input
                                type="text"
                                value={placeSearch.keyword}
                                placeholder="장소명 또는 주소를 입력해 주세요"
                                onChange={(event) => onPlaceSearchKeywordChange(event.currentTarget.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        onPlaceSearch();
                                    }
                                }}
                            />
                            <Button type="button" onClick={onPlaceSearch}>
                                검색
                            </Button>
                            <Button type="button" variant="ghost" onClick={onPlaceSearchClose}>
                                닫기
                            </Button>
                        </div>

                        {placeSearch.isLoading && <div className="integration-note">장소를 검색하는 중입니다.</div>}

                        {!placeSearch.isLoading && placeSearch.errorMessage && (
                            <div className="integration-note">{placeSearch.errorMessage}</div>
                        )}

                        {placeSearch.results.length > 0 && (
                            <div className="integration-list integration-scroll">
                                {placeSearch.results.map((place) => (
                                    <button
                                        key={`${place.id}-${place.x}-${place.y}`}
                                        type="button"
                                        className="timeline-integration__place-item"
                                        onClick={() => onPlaceSelect(place)}
                                    >
                                        <div className="integration-list-item__content">
                                            <strong className="integration-list-item__title">
                                                {place.place_name}
                                            </strong>
                                            <span className="integration-list-item__meta">
                                                {place.road_address_name || place.address_name}
                                            </span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TimelineComposerModal;
