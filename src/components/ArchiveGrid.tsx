import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ArchiveDetailPage, { type ArchiveItem as DetailItem } from './ArchiveDetailPage';

export type ArchiveItem = Omit<DetailItem, 'type'> & {
  type: DetailItem['type'] | 'website';
};

const isDetailItem = (item: ArchiveItem): item is DetailItem => item.type !== 'website';

// Jon Rafman style Archive Grid - Text-based minimal list
const ArchiveGrid: React.FC = () => {
  const DETAIL_HISTORY_STATE_KEY = 'archiveDetailId';
  const [items, setItems] = React.useState<ArchiveItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedItem, setSelectedItem] = React.useState<DetailItem | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    fetch('/api/archive', { cache: 'no-store' })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: ArchiveItem[]) => {
        setItems([...data].sort((first, second) => second.id - first.id));
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  // 타입별 아이콘
  const getIcon = (type: string) => {
    switch(type) {
      case 'youtube': return '𓆛';
      case 'video': return '𓁹';
      case 'image': return '𓉔';
      case 'text': return '𓀔'; // 텍스트 아이콘
      case 'website': return '𓀁'; // 웹사이트 아이콘 (인터넷/링크)
      default: return '𓊖';
    }
  };

  // 아이템 클릭 핸들러
  const handleItemClick = (item: ArchiveItem) => {
    if (!isDetailItem(item)) {
      // website 타입은 새 탭에서 열기
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else {
      // 다른 타입은 상세 페이지 열기
      setSelectedItem(item);
      window.history.pushState(
        { ...window.history.state, [DETAIL_HISTORY_STATE_KEY]: item.id },
        '',
        `${window.location.pathname}${window.location.search}#archive-${item.id}`
      );
    }
  };

  const handleDetailClose = React.useCallback(() => {
    const currentHistoryState = window.history.state as Record<string, unknown> | null;

    if (currentHistoryState?.[DETAIL_HISTORY_STATE_KEY]) {
      window.history.back();
      return;
    }

    setSelectedItem(null);
  }, []);

  React.useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const nextState = event.state as Record<string, unknown> | null;
      const nextDetailId = nextState?.[DETAIL_HISTORY_STATE_KEY];

      if (!nextDetailId) {
        setSelectedItem(null);
        return;
      }

      const nextItem = items.find((entry) => entry.id === Number(nextDetailId)) ?? null;
      setSelectedItem(nextItem && isDetailItem(nextItem) ? nextItem : null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [items]);

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-black flex items-center justify-center">
        <p className="text-white/70 font-mono text-sm">Loading...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="w-full min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <p 
            className="text-white/60 text-sm"
            style={{ fontFamily: 'Dotum, "돋움", sans-serif' }}
          >
            {failed ? '목록을 불러오지 못했습니다. 새로고침해 주세요.' : '아직 프로젝트가 없습니다.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full min-h-screen bg-black text-white">
        {/* Container - 더 넓고 여백 없이 */}
        <div className="w-full px-4 md:px-8 pt-28 sm:pt-32 pb-12">
          {/* Archive List - 헤더 제거, 바로 시작 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="space-y-0"
          >
            {items.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.02 }}
                onClick={() => handleItemClick(item)}
                className="group cursor-pointer py-3 px-2 border-b border-white/5 hover:bg-white/3 transition-all"
              >
                <div className="flex items-baseline gap-3">
                  {/* Icon */}
                  <span className="text-white/60 group-hover:text-white transition-colors flex-shrink-0 text-sm">
                    {getIcon(item.type)}
                  </span>
                  
                  {/* Title */}
                  <span 
                    className="text-sm md:text-base text-white/85 group-hover:text-white transition-all duration-150"
                    style={{ 
                      fontFamily: /[\u3131-\uD79D]/.test(item.title) 
                        ? 'Dotum, "돋움", sans-serif' 
                        : 'system-ui, -apple-system, sans-serif'
                    }}
                  >
                    {item.title}
                  </span>
                  
                  {/* Year */}
                  <span className="text-xs text-white/60 ml-auto flex-shrink-0 font-mono">
                    {item.year}
                  </span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Detail Page Modal */}
      <AnimatePresence>
        {selectedItem && (
          <ArchiveDetailPage 
            item={selectedItem} 
            onClose={handleDetailClose}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default ArchiveGrid;
