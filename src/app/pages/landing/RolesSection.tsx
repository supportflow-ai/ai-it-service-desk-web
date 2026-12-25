import { CheckOutlined } from '@ant-design/icons';
import { useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { DEMO_ROLES, DEMO_SCENARIOS, DEMO_STAGES, DEMO_TEAMS } from './landingScenarios';

interface PanelContentProps {
  roleKey: (typeof DEMO_ROLES)[number]['key'];
  baseId: string;
  scenario: (typeof DEMO_SCENARIOS)[number];
  stageIndex: number;
  teamIndex: number;
  counts: { closed: number; open: number; draft: number };
  onStage: (next: number) => void;
  onTeam: (next: number) => void;
  onRole: (next: number) => void;
  onReset: () => void;
}

function RolePanelBody({ roleKey, baseId, scenario, stageIndex, teamIndex, counts, onStage, onTeam, onRole, onReset }: PanelContentProps) {
  const team = DEMO_TEAMS[teamIndex];
  const stageLabel = DEMO_STAGES[stageIndex];

  if (roleKey === 'admin') {
    return (
      <>
        <h3>Tổng quan kịch bản minh họa</h3>
        <p className="lp-demo-desc">Theo dõi trạng thái các tình huống mô phỏng, đội hỗ trợ và phân quyền người dùng.</p>
        <div className="lp-demo-admin-grid" aria-label="Phân bố trạng thái mô phỏng">
          <div className="lp-demo-stat"><span>Đã đóng</span><strong>{counts.closed}</strong></div>
          <div className="lp-demo-stat"><span>Đang mở</span><strong>{counts.open}</strong></div>
          <div className="lp-demo-stat"><span>Bản nháp</span><strong>{counts.draft}</strong></div>
        </div>
        <div className="lp-demo-note"><span><strong>Đang chọn:</strong> {scenario.title} · {stageLabel} · Nhóm dự kiến: {team}</span></div>
        <div className="lp-demo-actions">
          <button type="button" className="lp-demo-go" onClick={() => onRole(1)}>Mở góc nhìn kỹ thuật viên →</button>
          <button type="button" className="lp-demo-alt" onClick={onReset}>Đặt lại mô phỏng</button>
        </div>
      </>
    );
  }

  if (roleKey === 'requester') {
    const notes = [
      scenario.requesterNote,
      'Đã tiếp nhận mô tả. Kỹ thuật viên sẽ kiểm tra gợi ý phân loại.',
      `Nhóm ${team} đang kiểm tra và trao đổi cách xử lý.`,
      scenario.resolutionNote,
      'Bạn đã xác nhận sự cố được khắc phục và đóng yêu cầu.',
    ];
    return (
      <>
        <h3>{scenario.title}</h3>
        <p className="lp-demo-desc">{scenario.summary}</p>
        <div className="lp-demo-note">{notes[stageIndex]}</div>
        <div className="lp-demo-actions">
          {stageIndex === 0 && <button type="button" className="lp-demo-go" onClick={() => onStage(1)}>Mô phỏng gửi yêu cầu →</button>}
          {(stageIndex === 1 || stageIndex === 2) && <button type="button" className="lp-demo-go" onClick={() => onRole(1)}>Xem phía kỹ thuật viên →</button>}
          {stageIndex === 3 && (
            <>
              <button type="button" className="lp-demo-go" onClick={() => onStage(4)}>Xác nhận đã hết lỗi ✓</button>
              <button type="button" className="lp-demo-alt" onClick={() => onStage(2)}>Báo vẫn còn lỗi</button>
            </>
          )}
          {stageIndex === 4 && (
            <>
              <button type="button" className="lp-demo-go" onClick={() => onRole(2)}>Xem góc nhìn quản trị →</button>
              <button type="button" className="lp-demo-alt" onClick={() => onStage(2)}>Mở lại</button>
            </>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <h3>{scenario.title}</h3>
      <p className="lp-demo-desc">{scenario.summary}</p>
      {stageIndex === 0 && <div className="lp-demo-note">Tình huống đang ở bước bản nháp. Nhấn mô phỏng nhận yêu cầu để thử duyệt phân loại.</div>}
      {stageIndex === 1 && (
        <div className="lp-demo-note lp-demo-note-info">
          <strong>Gợi ý phân loại minh họa · {scenario.category}</strong>
          <label className="lp-demo-field" htmlFor={`${baseId}-team`}>
            <span>Chọn nhóm tiếp nhận</span>
            <select id={`${baseId}-team`} value={teamIndex} onChange={(e) => onTeam(Number(e.target.value))}>
              {DEMO_TEAMS.map((label, idx) => <option key={label} value={idx}>{label}</option>)}
            </select>
          </label>
        </div>
      )}
      {stageIndex === 2 && (
        <div className="lp-demo-note lp-demo-note-mint">
          <strong>Ghi chú xử lý · {team}</strong>
          <span>{scenario.resolutionNote}</span>
        </div>
      )}
      {stageIndex === 3 && <div className="lp-demo-note">Đã gửi phản hồi khắc phục, đang chờ người gửi kiểm tra và xác nhận kết quả.</div>}
      {stageIndex === 4 && <div className="lp-demo-note lp-demo-note-mint">Người gửi đã xác nhận hoàn tất. Lịch sử xử lý và ghi chú nội bộ vẫn được lưu giữ.</div>}
      <div className="lp-demo-actions">
        {stageIndex === 0 && <button type="button" className="lp-demo-go" onClick={() => onStage(1)}>Mô phỏng nhận yêu cầu →</button>}
        {stageIndex === 1 && <button type="button" className="lp-demo-go" onClick={() => onStage(2)}>Duyệt và chuyển nhóm →</button>}
        {stageIndex === 2 && (
          <>
            <button type="button" className="lp-demo-go" onClick={() => onStage(3)}>Gửi kết quả khắc phục →</button>
            <button type="button" className="lp-demo-alt" onClick={() => onStage(1)}>Đổi nhóm</button>
          </>
        )}
        {stageIndex === 3 && <button type="button" className="lp-demo-go" onClick={() => onRole(0)}>Xem phía người gửi →</button>}
        {stageIndex === 4 && <button type="button" className="lp-demo-go" onClick={() => onRole(2)}>Xem góc nhìn quản trị →</button>}
      </div>
    </>
  );
}

export function RolesSection() {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [roleIndex, setRoleIndex] = useState(0);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [states, setStates] = useState<number[]>(() => [1, 2, 0]);
  const [teams, setTeams] = useState<number[]>(() => DEMO_SCENARIOS.map((item) => item.defaultTeamIndex));

  const role = DEMO_ROLES[roleIndex] ?? DEMO_ROLES[0];
  const scenario = DEMO_SCENARIOS[scenarioIndex] ?? DEMO_SCENARIOS[0];
  const stageIndex = states[scenarioIndex] ?? 0;
  const teamIndex = teams[scenarioIndex] ?? 0;
  const stageLabel = DEMO_STAGES[stageIndex] ?? DEMO_STAGES[0];
  const submitted = states.filter((s) => s > 0).length;
  const closed = states.filter((s) => s === 4).length;

  function updateStage(next: number) {
    setStates((prev) => prev.map((value, idx) => (idx === scenarioIndex ? next : value)));
  }

  function updateTeam(nextTeam: number) {
    setTeams((prev) => prev.map((value, idx) => (idx === scenarioIndex ? nextTeam : value)));
  }

  function resetDemo() {
    setStates([1, 2, 0]);
    setTeams(DEMO_SCENARIOS.map((item) => item.defaultTeamIndex));
    setScenarioIndex(0);
    setRoleIndex(0);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    const count = DEMO_ROLES.length;
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % count;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + count) % count;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;
    else return;
    event.preventDefault();
    setRoleIndex(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <section id="vai-tro" className="lp-section lp-section-tinted" aria-labelledby="vai-tro-title">
      <div className="lp-container">
        <div className="lp-section-head">
          <p className="lp-kicker">Phân quyền theo vai trò</p>
          <h2 id="vai-tro-title">Một hệ thống, ba góc nhìn.</h2>
          <p className="lp-section-lead">
            Chọn vai trò và tình huống minh họa để xem từng người dùng thao tác gì trên cùng một vòng đời yêu cầu.
          </p>
        </div>

        <div className="lp-demo">
          <div className="lp-role-tabs" role="tablist" aria-label="Góc nhìn theo vai trò">
            {DEMO_ROLES.map((item, idx) => (
              <button
                key={item.key}
                ref={(el) => { tabRefs.current[idx] = el; }}
                id={`${baseId}-tab-${item.key}`}
                type="button"
                role="tab"
                aria-selected={idx === roleIndex}
                aria-controls={`${baseId}-panel-${item.key}`}
                tabIndex={idx === roleIndex ? 0 : -1}
                className={`lp-role-tab lp-role-tab-${item.key}`}
                onClick={() => setRoleIndex(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                <span>{item.label}</span>
                <span className="lp-role-tab-code">{item.tag}</span>
              </button>
            ))}
          </div>

          <div
            id={`${baseId}-panel-${role.key}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${role.key}`}
            className={`lp-role-notebook lp-role-notebook-${role.key}`}
          >
            <aside className="lp-demo-aside" aria-label="Kịch bản minh họa">
              <p className="lp-demo-aside-label">Kịch bản minh họa</p>
              <div className="lp-demo-scenarios">
                {DEMO_SCENARIOS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={idx === scenarioIndex}
                    className="lp-demo-scenario"
                    onClick={() => setScenarioIndex(idx)}
                  >
                    <span className="lp-demo-scenario-title">{item.title}</span>
                    <span className="lp-demo-scenario-state">{DEMO_STAGES[states[idx] ?? 0] ?? DEMO_STAGES[0]}</span>
                  </button>
                ))}
              </div>
              <p className="lp-demo-disclaimer">Mô phỏng tại trình duyệt · không chứa dữ liệu thật</p>
            </aside>

            <article className="lp-demo-article" aria-live="polite">
              <div className="lp-demo-meta-row">
                <span className="lp-demo-stage-pill">{stageLabel}</span>
                <span className="lp-demo-kind">Tình huống mẫu</span>
              </div>

              {role.key !== 'admin' && (
                <div className="lp-demo-progress" aria-hidden="true">
                  {DEMO_STAGES.map((label, idx) => (
                    <i key={label} className={idx <= stageIndex ? 'is-done' : undefined} />
                  ))}
                </div>
              )}

              <RolePanelBody
                roleKey={role.key}
                baseId={baseId}
                scenario={scenario}
                stageIndex={stageIndex}
                teamIndex={teamIndex}
                counts={{ closed, open: submitted - closed, draft: states.length - submitted }}
                onStage={updateStage}
                onTeam={updateTeam}
                onRole={setRoleIndex}
                onReset={resetDemo}
              />

              <div className="lp-role-capabilities">
                <p className="lp-role-cap-heading">{role.summary}</p>
                <ul className="lp-role-list">
                  {role.items.map((item) => (
                    <li key={item}>
                      <CheckOutlined className="lp-check-icon" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
