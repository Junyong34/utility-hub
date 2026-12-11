'use client';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/ui/alert-dialog';

export function DefenseFundInfoDialog() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          aria-label="방위세공제 상세 설명 열기"
          className="inline-flex items-center rounded border border-hairline-strong bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          안내
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="flex max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <AlertDialogHeader className="shrink-0 justify-items-start border-b border-hairline-soft px-5 pt-5 pb-3 text-left">
          <AlertDialogTitle className="w-full text-left">
            방공제(방위세공제)란?
          </AlertDialogTitle>
          <AlertDialogDescription className="w-full text-left text-xs leading-5">
            은행이 대출 한도에서 미리 차감하는 소액임차인 보호 기준 금액입니다.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 text-left text-sm leading-6 text-muted-foreground">
          <div>
            <p className="font-semibold text-foreground">개념</p>
            <p className="mt-1">
              은행이 주택을 담보로 대출할 때, 소액임차인(세입자)의 보증금을
              보호하기 위해 대출금액에서 미리 차감하는 금액입니다.
            </p>
          </div>

          <div>
            <p className="font-semibold text-foreground">왜 존재하나요?</p>
            <p className="mt-1">
              <strong className="text-foreground">주택임대차보호법</strong>에
              따라 소액임차인은 경매 시 은행보다 먼저 보증금을 돌려받을 권리가
              있습니다. 은행은 나중에 손해를 볼 수 있으므로, 미리 해당 금액을
              대출한도에서 차감합니다.
            </p>
          </div>

          <div>
            <p className="font-semibold text-foreground">지역별 기준액</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li>
                • <strong className="text-foreground">서울</strong>: 5,500만원
              </li>
              <li>
                • <strong className="text-foreground">과밀억제권역</strong>{' '}
                (성남, 고양, 과천 등): 5,000만원
              </li>
              <li>
                • <strong className="text-foreground">광역시</strong> (부산,
                대구, 대전 등): 2,800만원
              </li>
              <li>
                • <strong className="text-foreground">기타 지방</strong>:
                2,000만원
              </li>
            </ul>
          </div>

          <div>
            <p className="font-semibold text-foreground">실제 영향 예시</p>
            <div className="mt-2 rounded-lg border border-hairline-soft bg-surface p-3.5 text-sm">
              <p>
                <strong className="text-foreground">아파트 가격</strong>: 5억원
              </p>
              <p>
                <strong className="text-foreground">LTV 70%</strong> → 이론상
                3.5억 대출 가능
              </p>
              <p className="mt-2 text-primary-deep dark:text-primary">
                <strong>서울 기준</strong>: 3.5억 − 5,500만원 ={' '}
                <strong>실제 대출 2.95억</strong>
              </p>
              <p className="mt-1 text-destructive">
                → 생각보다 5,500만원 더 많은 현금이 필요합니다.
              </p>
            </div>
          </div>
        </div>

        <AlertDialogFooter className="m-0 shrink-0 rounded-none border-t border-hairline-soft bg-surface/60 px-5 py-3">
          <AlertDialogCancel>닫기</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
