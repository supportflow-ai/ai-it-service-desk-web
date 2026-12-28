import type { ReactNode } from 'react';

interface WorkflowStep {
  code: string;
  tone: 'coral' | 'sky' | 'mint';
  art: ReactNode;
  title: string;
  text: string;
  hint: string;
}

const SendRequestArt = (
  <svg className="lp-step-art" viewBox="0 0 90 65" aria-hidden="true" focusable="false">
    <g
      transform="rotate(-9 44 34)"
      stroke="var(--lp-art-stroke)"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect x="14" y="14" width="58" height="40" rx="5" fill="var(--lp-art-paper)" />
      <path d="M16 18l27 20 27-20" fill="var(--accent)" stroke="var(--palette-ink)" />
      <path d="M17 51l18-17m35 17L51 34" fill="none" />
      <circle cx="70" cy="17" r="11" fill="var(--accent-coral)" stroke="var(--palette-ink)" />
      <path d="M65 17h10m-5-5v10" fill="none" stroke="var(--palette-ink)" />
    </g>
  </svg>
);

const TriageFolderArt = (
  <svg className="lp-step-art" viewBox="0 0 90 65" aria-hidden="true" focusable="false">
    <g stroke="var(--lp-art-stroke)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M15 52V16q0-4 4-4h18l8 7h26v33Z" fill="var(--accent)" stroke="var(--palette-ink)" />
      <path d="M15 52l7-25h56l-7 25Z" fill="var(--accent-sky)" stroke="var(--palette-ink)" />
      <path
        d="M57 5q1 12 12 13q-11 1-12 13q-1-12-12-13q11-1 12-13Z"
        fill="var(--palette-cream)"
        stroke="var(--palette-ink)"
      />
      <path d="M30 41h16" fill="none" stroke="var(--palette-ink)" />
    </g>
  </svg>
);

const ConfirmChecklistArt = (
  <svg className="lp-step-art" viewBox="0 0 90 65" aria-hidden="true" focusable="false">
    <g stroke="var(--lp-art-stroke)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="20" y="11" width="46" height="46" rx="6" fill="var(--lp-art-paper)" />
      <path d="M30 28h24M30 37h14M30 46h10" fill="none" />
      <rect x="32" y="6" width="22" height="10" rx="4" fill="var(--accent)" stroke="var(--palette-ink)" />
      <circle cx="64" cy="45" r="15" fill="var(--accent-mint)" stroke="var(--palette-ink)" />
      <path d="M56.5 45l5 5.5 10.5-12" fill="none" stroke="var(--palette-ink)" strokeWidth="2.2" />
    </g>
  </svg>
);

const steps: readonly WorkflowStep[] = [
  {
    code: '01',
    tone: 'coral',
    art: SendRequestArt,
    title: 'Gửi yêu cầu',
    text: 'Mô tả sự cố một lần, chọn danh mục và đính kèm tệp nếu cần để đội IT nắm rõ ngữ cảnh.',
    hint: 'Biểu mẫu gọn, tự định danh người gửi',
  },
  {
    code: '02',
    tone: 'sky',
    art: TriageFolderArt,
    title: 'Tiếp nhận và xử lý',
    text: 'Kỹ thuật viên kiểm tra gợi ý phân loại, nhận xử lý hoặc chuyển nhóm phù hợp kèm ghi chú nội bộ.',
    hint: 'AI gợi ý, con người quyết định cuối cùng',
  },
  {
    code: '03',
    tone: 'mint',
    art: ConfirmChecklistArt,
    title: 'Giải quyết và xác nhận',
    text: 'IT cập nhật cách khắc phục; người gửi xác nhận đóng yêu cầu hoặc mở lại nếu sự cố chưa ổn.',
    hint: 'Lưu đầy đủ lịch sử trao đổi minh bạch',
  },
];

export function WorkflowSection() {
  return (
    <section id="quy-trinh" className="lp-section lp-section-tinted" aria-labelledby="quy-trinh-title">
      <div className="lp-container">
        <div className="lp-section-head">
          <p className="lp-kicker">Cách hoạt động</p>
          <h2 id="quy-trinh-title">Ba bước xử lý sự cố.</h2>
          <p className="lp-section-lead">Trình tự rõ ràng từ lúc gửi yêu cầu đến khi xác nhận kết thúc.</p>
        </div>

        <ol className="lp-steps">
          {steps.map((step) => (
            <li className={`lp-step lp-step-${step.tone}`} key={step.code}>
              <div className="lp-step-visual" aria-hidden="true">
                {step.art}
              </div>
              <div className="lp-step-body">
                <span className={`lp-step-code lp-step-code-${step.tone}`}>Bước {step.code}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <span className="lp-step-hint">{step.hint}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
