import { useLocation, useNavigate } from 'react-router-dom'
import { useFakeCallStore } from '../store/fakeCallStore'

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function FakeCallOverlay() {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    callerName,
    callerNumber,
    scheduled,
    countdown,
    callState,
    callDuration,
    answerCall,
    declineCall,
    endCall,
    cancelSchedule,
  } = useFakeCallStore()

  if (callState === 'ringing') {
    return (
      <div className="call-screen">
        <style>{`
          .call-screen {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: linear-gradient(180deg, #1a1a2e 0%, #16213e 100%);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            padding: 80px 40px;
            z-index: 9999;
            animation: pulse 1s infinite;
          }
          @keyframes pulse {
            0% { background-color: #1a1a2e; }
            50% { background-color: #1e1e3a; }
            100% { background-color: #1a1a2e; }
          }
          .caller-avatar-big {
            width: 120px;
            height: 120px;
            border-radius: 50%;
            background: #7c5cbf;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 48px;
            color: #fff;
            font-weight: bold;
            box-shadow: 0 0 0 20px rgba(124,92,191,0.1),
                        0 0 0 40px rgba(124,92,191,0.05);
            animation: ring-pulse 1.5s infinite;
          }
          @keyframes ring-pulse {
            0% { box-shadow: 0 0 0 0 rgba(124,92,191,0.4); }
            70% { box-shadow: 0 0 0 40px rgba(124,92,191,0); }
            100% { box-shadow: 0 0 0 0 rgba(124,92,191,0); }
          }
          .caller-info { text-align: center; }
          .caller-name-big { color: #fff; font-size: 32px; font-weight: bold; margin-bottom: 8px; }
          .caller-number { color: #aaa; font-size: 16px; margin-bottom: 8px; }
          .ringing-text { color: #7c5cbf; font-size: 14px; }
          .call-buttons {
            display: flex;
            gap: 60px;
            align-items: center;
          }
          .decline-circle {
            width: 70px;
            height: 70px;
            border-radius: 50%;
            background: #ef4444;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 28px;
            border: none;
            color: #fff;
          }
          .answer-circle {
            width: 70px;
            height: 70px;
            border-radius: 50%;
            background: #22c55e;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 28px;
            border: none;
            color: #fff;
          }
          .btn-label { color: #aaa; font-size: 12px; text-align: center; margin-top: 8px; }
        `}</style>

        <div style={{ height: 40 }} />

        <div className="caller-avatar-big">
          {(callerName[0] || '?').toUpperCase()}
        </div>

        <div className="caller-info">
          <div className="caller-name-big">{callerName}</div>
          <div className="caller-number">{callerNumber}</div>
          <div className="ringing-text">Incoming call...</div>
        </div>

        <div className="call-buttons">
          <div style={{ textAlign: 'center' }}>
            <button className="decline-circle" onClick={declineCall}>📵</button>
            <div className="btn-label">Decline</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <button className="answer-circle" onClick={answerCall}>📞</button>
            <div className="btn-label">Answer</div>
          </div>
        </div>
      </div>
    )
  }

  if (callState === 'active') {
    return (
      <div className="active-call-screen">
        <style>{`
          .active-call-screen {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: #0f0f13;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            padding: 80px 40px;
            z-index: 9999;
          }
          .active-avatar {
            width: 100px;
            height: 100px;
            border-radius: 50%;
            background: #7c5cbf;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 40px;
            color: #fff;
            font-weight: bold;
          }
          .active-name { color: #fff; font-size: 28px; font-weight: bold; margin-bottom: 8px; text-align: center; }
          .active-duration { color: #22c55e; font-size: 18px; text-align: center; }
          .end-btn {
            width: 70px;
            height: 70px;
            border-radius: 50%;
            background: #ef4444;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 28px;
            border: none;
            color: #fff;
          }
        `}</style>

        <div style={{ height: 40 }} />
        <div className="active-avatar">{(callerName[0] || '?').toUpperCase()}</div>
        <div>
          <div className="active-name">{callerName}</div>
          <div className="active-duration">{formatTime(callDuration)}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <button className="end-btn" onClick={endCall}>📵</button>
          <div style={{ color: '#aaa', fontSize: '12px', marginTop: '8px' }}>End Call</div>
        </div>
      </div>
    )
  }

  if (scheduled && location.pathname !== '/fakecall') {
    return (
      <div
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 900,
          background: '#1a1a24',
          border: '1px solid #7c5cbf',
          borderRadius: '12px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
          fontSize: '13px',
          color: '#fff',
        }}
      >
        <span style={{ cursor: 'pointer' }} onClick={() => navigate('/fakecall')}>
          📞 {callerName} in <strong style={{ color: '#a855f7' }}>{formatTime(countdown)}</strong>
        </span>
        <button
          onClick={cancelSchedule}
          style={{
            background: '#2a2a38',
            color: '#aaa',
            border: '1px solid #3a3a4a',
            borderRadius: '6px',
            padding: '3px 8px',
            cursor: 'pointer',
            fontSize: '11px',
            fontFamily: 'inherit',
          }}
        >
          Cancel
        </button>
      </div>
    )
  }

  return null
}
