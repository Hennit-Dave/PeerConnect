'use client';

import DigitalSambaEmbedded from '@digitalsamba/embedded-sdk';
import PhoneOff from 'lucide-react/icons/phone-off';
import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';

import { isLocalLeave } from '../schemas';

type VideoCallFrameProps = {
  roomUrl: string;
  isLeaving: boolean;
  /** Called once when this device leaves the room, from the room's own button or ours. */
  onLeave: () => void;
};

/**
 * The only file that imports the Digital Samba SDK or renders its frame (B-06, R-10). The frame
 * gets exactly the permissions a call needs (SEC-14). There is no provider webhook: leaving is
 * reported here and the parent calls complete_booking (R-06).
 */
export function VideoCallFrame({ roomUrl, isLeaving, onLeave }: VideoCallFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const callRef = useRef<DigitalSambaEmbedded | null>(null);
  const onLeaveRef = useRef(onLeave);

  useEffect(() => {
    onLeaveRef.current = onLeave;
  }, [onLeave]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    // Passing our frame keeps our allow attribute; the SDK only sets the room URL on it.
    const call = new DigitalSambaEmbedded({ frame, url: roomUrl }, {}, true);
    callRef.current = call;
    call.on('userLeft', (event: unknown) => {
      if (isLocalLeave(event)) onLeaveRef.current();
    });
    call.on('sessionEnded', () => onLeaveRef.current());

    return () => {
      // The SDK has no destroy method. Dropping its listeners and the frame's page ends the call
      // on this device and keeps a stale instance from calling back.
      call.removeAllListeners();
      frame.removeAttribute('src');
      callRef.current = null;
    };
  }, [roomUrl]);

  function leave() {
    callRef.current?.leaveSession();
    onLeaveRef.current();
  }

  // From `lg` the frame grows into the height the wide page leaves, never under its 16:9 box.
  return (
    <div className="flex flex-col gap-4 lg:grow">
      <iframe
        ref={frameRef}
        title="Video call"
        allow="camera; microphone; autoplay; display-capture"
        className="aspect-square w-full rounded-card border border-outline-variant bg-surface-container sm:aspect-video lg:grow"
      />
      <Button
        variant="outline"
        className="self-start text-sm"
        isPending={isLeaving}
        onClick={leave}
      >
        <PhoneOff aria-hidden="true" className="size-5 shrink-0" />
        {isLeaving ? 'Leaving…' : 'Leave call'}
      </Button>
    </div>
  );
}
