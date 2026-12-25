import {
  formatDateRange,
  formatDday,
  formatShortDate,
  getScheduleCategoryLabel,
} from '../../public';
import { PrintCheckBox } from './PrintCheckBox';
import {
  PRINT_TABLE_CLASS,
  PrintPageFrame,
  PrintSectionTitle,
} from './PrintPageFrame';
import type { PrintOptions, PrintReportData } from './print-types';

/** 인쇄 2쪽: 작업 일정 · 단계별 할 일 · 메모 */
export function PrintSchedulePage({
  data,
  options,
}: {
  data: PrintReportData;
  options: PrintOptions;
}) {
  const { basics } = data;
  const timeline = options.hideCompleted
    ? data.timeline.filter(entry => !entry.done)
    : data.timeline;

  return (
    <PrintPageFrame
      title="입주·이사 보고서 · 일정과 할 일"
      unitLabel={data.unitLabel}
      printedOn={data.printedOn}
      pageNumber={2}
      pageCount={2}
    >
      <div data-print-block>
        <PrintSectionTitle
          meta={`잔금 ${basics.balanceDate ? formatShortDate(basics.balanceDate, false) : '미정'} ${formatDday(data.balanceDday)} · 이사 ${
            basics.moveInDate
              ? formatShortDate(basics.moveInDate, false)
              : '미정'
          } ${formatDday(data.moveInDday)} · 총 ${data.totalTimelineCount}건, 남은 ${data.remainingTimelineCount}건${
            options.remainingOnly ? ' · 남은 일정만' : ''
          }`}
        >
          4. 작업 일정
        </PrintSectionTitle>
        {timeline.length === 0 ? (
          <p className="text-slate">표시할 일정이 없습니다.</p>
        ) : (
          <table className={PRINT_TABLE_CLASS}>
            <thead>
              <tr>
                <th scope="col">날짜</th>
                <th scope="col">분류</th>
                <th scope="col">일정</th>
                <th scope="col">업체·연락처</th>
                <th scope="col" className="w-12 text-center">
                  완료
                </th>
              </tr>
            </thead>
            <tbody>
              {timeline.map(entry => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap tabular-nums">
                    {formatDateRange(entry.startDate, entry.endDate)}
                  </td>
                  <td className="whitespace-nowrap">
                    {getScheduleCategoryLabel(entry.category)}
                  </td>
                  <td>
                    {entry.title}
                    {!entry.allDay && entry.startTime
                      ? ` ${entry.startTime}`
                      : ''}
                  </td>
                  <td className="text-slate">
                    {entry.source === 'balance-date'
                      ? '납부 내역 1쪽 참고'
                      : entry.vendor || '-'}
                  </td>
                  <td className="text-center">
                    <PrintCheckBox checked={entry.done} label={entry.title} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data.overlapDays.length > 0 ? (
          <p className="mt-1 text-xs">
            같은 날 겹치는 일정:{' '}
            {data.overlapDays
              .map(
                day =>
                  `${formatShortDate(day.date, false)} ${day.events.map(event => event.title).join(' · ')}`
              )
              .join(' / ')}
            . 업체와 작업 순서 확인
          </p>
        ) : null}
      </div>

      <div data-print-block>
        <PrintSectionTitle
          meta={`완료 ${data.checklist.doneCount} / ${data.checklist.totalCount}${
            options.hideCompleted ? ' · 완료 항목 숨김' : ''
          }`}
        >
          5. 단계별 할 일
        </PrintSectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
          {data.checklist.stages.map(stage => {
            const entries = options.hideCompleted
              ? stage.entries.filter(entry => !entry.done)
              : stage.entries;

            return (
              <div key={stage.stageId} data-print-block>
                <p className="mb-1 font-semibold">
                  {stage.order}. {stage.title}
                  {stage.period ? (
                    <span className="ml-1 text-xs font-normal text-slate">
                      {stage.period}
                    </span>
                  ) : null}
                </p>
                {entries.length === 0 ? (
                  <p className="text-xs text-slate">모두 완료</p>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {entries.map(entry => (
                      <li key={entry.id} className="flex items-start gap-2">
                        <PrintCheckBox
                          checked={entry.done}
                          label={entry.label}
                        />
                        <span>
                          {entry.label}
                          {entry.note ? (
                            <span className="text-xs text-slate">
                              {' '}
                              ({entry.note})
                            </span>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div data-print-block>
        <PrintSectionTitle>메모</PrintSectionTitle>
        {data.checklistMemo.trim() ? (
          <p className="whitespace-pre-wrap wrap-anywhere">
            {data.checklistMemo}
          </p>
        ) : (
          <div className="flex flex-col gap-6 pt-2" aria-hidden="true">
            <div className="border-b border-hairline-strong" />
            <div className="border-b border-hairline-strong" />
            <div className="border-b border-hairline-strong" />
          </div>
        )}
      </div>
    </PrintPageFrame>
  );
}
