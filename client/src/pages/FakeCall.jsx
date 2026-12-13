import { useFakeCallStore } from '../store/fakeCallStore'

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function FakeCall() {
  const {
    callerName,
    callerNumber,
    delay,
    scheduled,
    countdown,
    setCallerName,
    setCallerNumber,
    setDelay,
    scheduleCall,
    testCallNow,
    cancelSchedule,
  } = useFakeCallStore()

  return (
    <div className="fakecall-wrapper">
      <style>{`
        .fakecall-wrapper {
          max-width: 480px;
          margin: 0 auto;
        }
        .fakecall-header {
          margin-bottom: 24px;
        }
        .fakecall-title {
          color: #fff;
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 8px;
        }
        .fakecall-subtitle {
          color: #888;
          font-size: 14px;
        }
        .setup-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 20px;
        }
        .setup-label {
          color: #aaa;
          font-size: 13px;
          margin-bottom: 8px;
          display: block;
        }
        .setup-input {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
          margin-bottom: 16px;
          font-family: inherit;
        }
        .delay-options {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }
        .delay-btn {
          padding: 8px 16px;
          border-radius: 20px;
          border: 1px solid #3a3a4a;
          background: #2a2a38;
          color: #888;
          cursor: pointer;
          font-size: 13px;
          font-family: inherit;
        }
        .delay-btn.active {
          background: #7c5cbf;
          color: #fff;
          border-color: #7c5cbf;
        }
        .schedule-btn {
          width: 100%;
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 14px;
          cursor: pointer;
          font-size: 16px;
          font-weight: bold;
          font-family: inherit;
        }
        .countdown-card {
          background: #1a1a24;
          border: 1px solid #7c5cbf;
          border-radius: 12px;
          padding: 24px;
          text-align: center;
        }
        .countdown-title {
          color: #aaa;
          font-size: 14px;
          margin-bottom: 8px;
        }
        .countdown-time {
          color: #7c5cbf;
          font-size: 48px;
          font-weight: bold;
          margin-bottom: 16px;
        }
        .countdown-info {
          color: #fff;
          font-size: 16px;
          margin-bottom: 20px;
        }
        .cancel-btn {
          background: #2a2a38;
          color: #888;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 24px;
          cursor: pointer;
          font-size: 14px;
          font-family: inherit;
        }
        .preview-card {
          background: #2a2a38;
          border-radius: 12px;
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 16px;
        }
        .preview-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: #7c5cbf;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          color: #fff;
          font-size: 20px;
          flex-shrink: 0;
        }
        .preview-name { color: #fff; font-size: 16px; font-weight: bold; }
        .preview-number { color: #888; font-size: 13px; }
        .test-btn {
          width: 100%;
          background: #2a2a38;
          color: #aaa;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 12px;
          cursor: pointer;
          font-size: 14px;
          margin-top: 12px;
          font-family: inherit;
        }
      `}</style>

      <div className="fakecall-header">
        <h2 className="fakecall-title">📞 Fake Call</h2>
        <p className="fakecall-subtitle">
          Set up a fake call to escape any situation! (Keeps running even if you switch pages)
        </p>
      </div>

      {!scheduled ? (
        <div className="setup-card">
          <label className="setup-label">Caller Name</label>
          <input
            className="setup-input"
            placeholder="e.g. Mom, Boss, Doctor..."
            value={callerName}
            onChange={(e) => setCallerName(e.target.value)}
          />

          <label className="setup-label">Caller Number</label>
          <input
            className="setup-input"
            placeholder="e.g. +91 98765 43210"
            value={callerNumber}
            onChange={(e) => setCallerNumber(e.target.value)}
          />

          <label className="setup-label">Call me in...</label>
          <div className="delay-options">
            {[1, 2, 5, 10, 15, 30].map(d => (
              <button
                key={d}
                className={`delay-btn ${delay === d ? 'active' : ''}`}
                onClick={() => setDelay(d)}
              >
                {d} min
              </button>
            ))}
          </div>

          <div className="preview-card">
            <div className="preview-avatar">
              {callerName[0]?.toUpperCase() || '?'}
            </div>
            <div>
              <div className="preview-name">{callerName || 'Caller Name'}</div>
              <div className="preview-number">{callerNumber}</div>
            </div>
          </div>

          <button className="test-btn" onClick={testCallNow}>
            🔔 Test Call Now
          </button>

          <br /><br />

          <button className="schedule-btn" onClick={scheduleCall}>
            📅 Schedule Fake Call
          </button>
        </div>
      ) : (
        <div className="countdown-card">
          <div className="countdown-title">Fake call coming in</div>
          <div className="countdown-time">{formatTime(countdown)}</div>
          <div className="countdown-info">
            📞 <strong>{callerName}</strong> will call you soon
          </div>
          <button className="cancel-btn" onClick={cancelSchedule}>
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
