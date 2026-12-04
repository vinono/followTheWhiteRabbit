import { type Ref } from "react";

interface EndScreenProps {
  onOpenTicket?: () => void;
  ticketTriggerRef?: Ref<HTMLButtonElement>;
}

export function EndScreen({ onOpenTicket, ticketTriggerRef }: EndScreenProps) {
  return (
    <div className="artworkFrame textFrame endFrame">
      <h1 className="srOnly">END</h1>
      <svg className="endHandwriting" viewBox="0 0 300 140" fill="none" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <path
            className="endStroke endStroke1"
            pathLength={1}
            d="M91 30 C78 29 62 32 47 34 L34 108 Q59 105 80 107"
          />
          <path
            className="endStroke endStroke2"
            pathLength={1}
            d="M44 68 L79 65"
          />
          <path
            className="endStroke endStroke3"
            pathLength={1}
            d="M109 108 Q116 66 122 31 C129 57 140 87 153 108 Q160 68 170 28"
          />
          <path
            className="endStroke endStroke4"
            pathLength={1}
            d="M195 33 Q188 71 181 108"
          />
          <path
            className="endStroke endStroke5"
            pathLength={1}
            d="M193 33 C257 17 268 51 252 79 C240 100 211 110 181 108"
          />
        </g>
      </svg>
      {onOpenTicket && (
        <button
          ref={ticketTriggerRef}
          type="button"
          className="endTicketButton"
          onClick={onOpenTicket}
          aria-haspopup="dialog"
        >
          领取观展车票 <span aria-hidden="true">↗</span>
        </button>
      )}
    </div>
  );
}
