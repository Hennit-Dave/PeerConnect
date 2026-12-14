'use client';

import { useMutation } from '@tanstack/react-query';

import { sendReport, type ReportInput } from '../queries';

export function useSendReport() {
  return useMutation<void, Error, ReportInput>({
    mutationFn: sendReport,
    // The default waits for a connection without saying so. This fails and shows the error.
    networkMode: 'always',
  });
}
