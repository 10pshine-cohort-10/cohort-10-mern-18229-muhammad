import { act, renderHook } from '@testing-library/react';
import { io } from 'socket.io-client';
import { useDebounce } from './useDebounce';
import { useNotesSocket } from './useNotesSocket';

jest.mock('socket.io-client', () => ({ io: jest.fn() }));

describe('useDebounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('only updates after the delay', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), {
      initialProps: { value: 'a' },
    });
    rerender({ value: 'ab' });
    expect(result.current).toBe('a');

    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(result.current).toBe('ab');
  });
});

describe('useNotesSocket', () => {
  const handlers = new Map<string, () => void>();
  const socket = {
    on: jest.fn((event: string, handler: () => void) => handlers.set(event, handler)),
    off: jest.fn(),
    disconnect: jest.fn(),
  };

  beforeEach(() => {
    handlers.clear();
    jest.mocked(io).mockReturnValue(socket as never);
  });

  it('does not connect without a token', () => {
    renderHook(() => useNotesSocket(null, jest.fn()));
    expect(io).not.toHaveBeenCalled();
  });

  it('connects with the token, relays events and cleans up', () => {
    const onChange = jest.fn();
    const { unmount } = renderHook(() => useNotesSocket('tok', onChange));

    expect(io).toHaveBeenCalledWith(expect.objectContaining({ auth: { token: 'tok' } }));
    expect([...handlers.keys()]).toEqual(['note:created', 'note:updated', 'note:deleted', 'notes:imported']);

    handlers.get('note:updated')?.();
    expect(onChange).toHaveBeenCalledTimes(1);

    unmount();
    expect(socket.off).toHaveBeenCalledTimes(4);
    expect(socket.disconnect).toHaveBeenCalled();
  });
});
