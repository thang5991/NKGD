import React, { useState } from 'react';
import { Compass, Pencil, Plus, Trash2, CheckSquare } from 'lucide-react';
import { usePlaybook } from '../../hooks/usePlaybook';
import { useToast } from '../../hooks/useToast';
import { Modal } from '../../components/common/Modal';
import { PlaybookSetup } from '../../types/playbook';

export const PlaybookManager: React.FC = () => {
  const { setups, upsertSetup, removeSetup } = usePlaybook();
  const { showToast } = useToast();

  const [editing, setEditing] = useState<PlaybookSetup | null | 'new'>(null);
  const [name, setName] = useState('');
  const [timeframes, setTimeframes] = useState('');
  const [description, setDescription] = useState('');
  const [checklistText, setChecklistText] = useState('');
  const [saving, setSaving] = useState(false);

  const openModal = (setup?: PlaybookSetup) => {
    setEditing(setup || 'new');
    setName(setup?.name || '');
    setTimeframes(setup?.timeframes || '');
    setDescription(setup?.description || '');
    setChecklistText(setup?.checklist.join('\n') || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Vui lòng nhập tên Setup', 'warn');
      return;
    }
    try {
      setSaving(true);
      await upsertSetup({
        id: editing !== 'new' && editing ? editing.id : undefined,
        name,
        timeframes,
        description,
        checklist: checklistText.split('\n'),
      });
      setEditing(null);
      showToast(editing === 'new' ? 'Đã thêm Setup vào Playbook' : 'Đã cập nhật Setup', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (setup: PlaybookSetup) => {
    if (!confirm(`Xóa setup "${setup.name}" khỏi Playbook?`)) return;
    await removeSetup(setup.id);
    showToast('Đã xóa Setup', 'info');
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-accent-soft text-accent">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text">Playbook & Chuẩn hóa Setup</h3>
            <p className="text-xs text-muted mt-0.5">
              Định nghĩa các mô hình vào lệnh chuẩn cùng checklist điều kiện để chọn nhanh khi ghi nhật ký.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-bold text-bg hover:bg-accent-hover"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Thêm Setup</span>
        </button>
      </div>

      {setups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-muted">
          Chưa có Setup mẫu nào. Thêm Setup (VD: Liquidity Sweep, Breakout Retest...) để chuẩn hóa thống kê trên Dashboard.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {setups.map((setup) => (
            <div key={setup.id} className="rounded-xl border border-line bg-bg-soft p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-text">{setup.name}</div>
                  {setup.timeframes && (
                    <div className="text-[10px] text-accent font-mono mt-0.5">{setup.timeframes}</div>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openModal(setup)}
                    className="p-1 text-muted hover:text-text rounded hover:bg-surface-2"
                    title="Chỉnh sửa"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(setup)}
                    className="p-1 text-muted hover:text-loss rounded hover:bg-loss-soft"
                    title="Xóa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {setup.description && (
                <p className="text-[11px] text-muted leading-relaxed">{setup.description}</p>
              )}
              {setup.checklist.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-line/50">
                  {setup.checklist.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 text-[10px] text-muted-2">
                      <CheckSquare className="w-3 h-3 text-accent shrink-0" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!editing}
        onClose={() => !saving && setEditing(null)}
        title={editing === 'new' ? 'Thêm Setup vào Playbook' : 'Chỉnh sửa Setup'}
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">Tên Setup *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Liquidity Sweep + MSS"
                className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">Khung thời gian</label>
              <input
                value={timeframes}
                onChange={(e) => setTimeframes(e.target.value)}
                placeholder="VD: H1 / M15"
                className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-muted mb-1">Mô tả quy tắc vào lệnh</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả bối cảnh thị trường và điểm kích hoạt..."
              className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-muted mb-1">Checklist xác nhận (mỗi dòng 1 điều kiện)</label>
            <textarea
              rows={4}
              value={checklistText}
              onChange={(e) => setChecklistText(e.target.value)}
              placeholder={'Quét thanh khoản đỉnh/đáy phiên trước\nCó nến phá cấu trúc (MSS)\nTỷ lệ R:R tối thiểu 1:2'}
              className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text font-mono outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg text-xs text-muted hover:bg-surface-2"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-bg text-xs font-bold disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu Setup'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
