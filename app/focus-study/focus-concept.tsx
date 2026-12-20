'use client';

import { useRef, useState } from 'react';
import { RiArrowRightLine, RiArrowLeftLine, RiCheckLine, RiCloseLine, RiSearchLine, RiHistoryLine, RiArrowRightUpLine } from '@remixicon/react';
import { SlackIcon, LinearIcon, FigmaIcon } from '@/components/icons/BrandIcons';
import s from './focus.module.css';

type Decision = { id: string; name: string; detail: string; state: string; source: string; time: string };
const initialDecisions: Decision[] = [
  { id: 'avatar', name: 'Загрузка аватара', detail: 'Slack: включить в MVP. Linear: вне скоупа. Команда ещё не согласовала единый ответ.', state: 'Есть расхождение', source: 'Slack · Linear', time: 'Сегодня, 10:42' },
  { id: 'pricing', name: 'Новая страница тарифов', detail: 'Дизайн готов к передаче. До начала разработки нужно выбрать: два тарифа или три.', state: 'Нужно решение', source: 'Figma · Slack', time: 'Сегодня, 09:20' },
  { id: 'guest', name: 'Покупка без регистрации', detail: 'Включена в MVP. Регистрацию предлагаем после оплаты, она не блокирует покупку.', state: 'Согласовано', source: 'Slack', time: 'Сегодня, 09:15' },
  { id: 'onboarding', name: 'Онбординг в три шага', detail: 'Сократить первый вход до трёх шагов. Дополнительные настройки перенесены в профиль.', state: 'В работе', source: 'Linear', time: 'Вчера, 17:30' },
  { id: 'export', name: 'Экспорт в CSV', detail: 'Оставляем в следующем релизе. В MVP доступен просмотр данных в продукте.', state: 'Вне MVP', source: 'Linear', time: 'Вчера, 16:10' },
  { id: 'theme', name: 'Светлая тема', detail: 'Для первого релиза согласована светлая тема. Тёмную тему обсудим после запуска.', state: 'Согласовано', source: 'Figma', time: '11 декабря' },
  { id: 'email', name: 'Вход по ссылке из письма', detail: 'Вход без пароля. Ссылка одноразовая, повторный запрос доступен на экране входа.', state: 'Согласовано', source: 'Slack', time: '10 декабря' },
];

export default function FocusConcept() {
  const [view, setView] = useState<'focus' | 'registry'>('focus');
  const [decisions, setDecisions] = useState(initialDecisions);
  const [resolved, setResolved] = useState<string[]>([]);
  const [clarified, setClarified] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Все');
  const [detail, setDetail] = useState<Decision | null>(null);
  const [notice, setNotice] = useState('');
  const [showSources, setShowSources] = useState(false);
  const [studyFont, setStudyFont] = useState<'Satoshi' | 'General Sans'>('Satoshi');
  const dialog = useRef<HTMLDialogElement>(null);
  const openQuestions = 2 - resolved.length;
  const changes = [
    ...resolved.map(id => ({ title: id === 'avatar' ? 'Расхождение по аватару закрыто' : 'Для страницы тарифов выбраны два тарифа', text: 'Вы зафиксировали решение', time: 'Только что', id })),
    { title: 'Покупка без регистрации вошла в MVP', text: 'Анна подтвердила решение в Slack', time: '09:15', id: 'guest' },
    { title: 'Онбординг сократили до трёх шагов', text: 'Михаил начал работу в Linear', time: 'Вчера', id: 'onboarding' },
    { title: 'Экспорт в CSV перенесли за рамки MVP', text: 'Обновлён скоуп в Linear', time: 'Вчера', id: 'export' },
  ];

  function openDetail(row: Decision) {
    setDetail(row);
    dialog.current?.showModal();
  }
  function resolve(id: string, text: string) {
    setResolved(items => items.includes(id) ? items : [...items, id]);
    setDecisions(items => items.map(row => row.id === id ? { ...row, state: 'Согласовано', detail: text, time: 'Только что' } : row));
    setNotice('Решение сохранено в прототипе. История обновлена.');
    dialog.current?.close();
  }
  function reset(calm = false) {
    setResolved(calm ? ['avatar', 'pricing'] : []);
    setClarified(calm);
    setDecisions(initialDecisions.map(row => calm && ['avatar', 'pricing'].includes(row.id)
      ? { ...row, state: 'Согласовано', detail: row.id === 'avatar' ? 'Загрузку аватара включили в MVP.' : 'Для первого релиза выбраны два тарифа.' }
      : row));
    setNotice('');
    setView('focus');
    setShowSources(false);
  }
  const visible = decisions.filter(row => (filter === 'Все' || row.state === filter) && `${row.name} ${row.detail}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className={s.root} lang="ru" style={{ fontFamily: `'${studyFont}', var(--font-switzer), sans-serif` }}>
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&f[]=general-sans@400,500,600&display=swap"
      />
      <div className={s.studyBar}>
        <span><span className={s.studyDot} /> UX CONCEPT · 01 <span className={s.studyNote}>Демонстрационные данные · изменения только на странице</span></span>
        <div>
          {(['Satoshi', 'General Sans'] as const).map(f => (
            <button key={f} onClick={() => setStudyFont(f)} style={studyFont === f ? { textDecoration: 'underline', textUnderlineOffset: 3 } : undefined}>{f}</button>
          ))}
          <button onClick={() => reset(false)}>Есть вопросы</button><button onClick={() => reset(true)}>Всё спокойно</button><button onClick={() => reset(false)} aria-label="Сбросить прототип"><RiHistoryLine size={15} /></button>
        </div>
      </div>
      <header className={s.header}>
        <a href="/focus-study" className={s.logo} aria-label="Klynt — начало концепции"><img src="/klynt_logo_woodmark.svg" alt="" width={27} height={27} />klynt</a>
        <span className={s.headerSlash}>/</span><span className={s.project}>Deep Signal <span>MVP</span></span>
        <div className={s.headerRight}><span className={s.people}><i>А</i><i>М</i><i>Д</i></span><span className={s.avatar}>Д</span></div>
      </header>
      <main className={s.main}>
        <div className={s.context}><span>ПРОЕКТ / DEEP SIGNAL</span><span className={s.coverage}><span /> Slack, Linear, Figma · в примере проверены в 10:45</span></div>
        <nav className={s.nav} aria-label="Разделы проекта">
          <div><button className={view === 'focus' ? s.activeTab : ''} onClick={() => setView('focus')}>Сейчас {openQuestions > 0 && <span>{openQuestions}</span>}</button><button className={view === 'registry' ? s.activeTab : ''} onClick={() => setView('registry')}>Все решения <span>{decisions.length}</span></button></div>
          <span className={s.date}>13 декабря</span>
        </nav>

        {view === 'focus' ? <>
          <section className={s.intro}>
            <div className={s.eyebrow}>{openQuestions ? 'ЕСТЬ ЧТО ОБСУДИТЬ' : 'МОЖНО ДВИГАТЬСЯ ДАЛЬШЕ'}</div>
            <h1>{openQuestions ? <>У команды {openQuestions === 2 ? 'два открытых вопроса.' : 'остался один вопрос.'}</> : <>Главные вопросы решены.</>}</h1>
            <p>{openQuestions ? 'Вот где нужен общий ответ, чтобы работа продолжилась.' : 'В отслеживаемых источниках нет открытых расхождений. Последние изменения — ниже.'}</p>
          </section>
          {!resolved.includes('avatar') && <section className={s.lead}>
            <div className={s.leadMeta}><span><i /> ИСТОЧНИКИ РАСХОДЯТСЯ</span><span>Сегодня, 10:42</span></div>
            <h2>Так аватары всё-таки<br className={s.desktopBreak} /> входят в MVP?</h2>
            <p className={s.leadDescription}>В Slack команда решила добавить загрузку аватара.<br />В Linear задача по-прежнему за рамками первого релиза.</p>
            <div className={s.evidence}>
              <div><span className={s.source}><SlackIcon size={17} /> Slack <small>#product · Анна</small></span><blockquote>«Давайте включим загрузку аватара в MVP. Это нужно для профиля.»</blockquote><span className={s.evidenceTime}>Сегодня, 10:32</span></div>
              <div><span className={s.source}><LinearIcon size={17} /> Linear <small>DS–42 · Михаил</small></span><blockquote>Загрузка аватара<span className={s.scopeTag}>Вне MVP</span></blockquote><span className={s.evidenceTime}>Обновлено вчера, 16:40</span></div>
            </div>
            <div className={s.leadFooter}><span>Нужно согласовать скоуп первого релиза</span><button className={s.primary} onClick={() => openDetail(decisions[0])}>Разобраться <RiArrowRightLine size={17} /></button></div>
          </section>}
          {!resolved.includes('pricing') && <button className={s.question} onClick={() => openDetail(decisions[1])}>
            <span className={s.questionMark}>?</span><span className={s.questionText}><span className={s.eyebrow}>НУЖЕН ВЫБОР КОМАНДЫ</span><strong>Два тарифа или три на запуске?</strong><span>Макеты готовы. Выбор нужен до передачи в разработку.</span></span><span className={s.questionSource}><FigmaIcon size={18} /> <RiArrowRightLine size={20} /></span>
          </button>}
          {openQuestions === 0 && <div className={s.calm}><span className={s.calmCheck}><RiCheckLine size={28} /></span><div><strong>Ничего не требует решения прямо сейчас</strong><p>Согласованные решения остаются в памяти проекта.</p></div><button className={s.textButton} onClick={() => setView('registry')}>Открыть реестр <RiArrowRightLine size={17} /></button></div>}
          <section className={s.changes}>
            <div className={s.sectionHead}><h2>Пока вас не было</h2><span>С последнего визита · вчера, 15:00</span></div>
            {changes.map(change => <button className={s.change} key={change.id} onClick={() => openDetail(decisions.find(row => row.id === change.id)!)}>
              <span className={s.changeIcon}>{change.id === 'export' ? '↗' : <RiCheckLine size={17} />}</span><span><strong>{change.title}</strong><small>{change.text}</small></span><time>{change.time}</time><RiArrowRightUpLine size={17} />
            </button>)}
          </section>
          {!clarified && <section className={s.clarify}>
            <div><span className={s.eyebrow}>УТОЧНЕНИЕ ДЛЯ KLYNT</span><h3>«Тёмную тему — после запуска». Это решение?</h3><p>В сообщении нет явного подтверждения. Помогите отличить договорённость от предложения.</p><details><summary>Показать исходное сообщение</summary><blockquote>Михаил · #product · вчера, 14:20<br />«Может, тёмную тему после запуска? Сейчас успеть бы основное.»</blockquote></details></div>
            <div className={s.clarifyActions}><button onClick={() => { setClarified(true); setNotice('Отмечено как предложение. Решения проекта не изменились.'); }}>Пока предложение</button><button onClick={() => { setClarified(true); setDecisions(rows => rows.map(row => row.id === 'theme' ? { ...row, detail: 'Тёмную тему отложили до запуска. Для MVP согласована светлая тема.', time: 'Только что' } : row)); setNotice('Уточнение добавлено к решению о теме.'); }}>Да, договорились</button></div>
          </section>}
          <div className={s.registryLink}><span>Не всё требует внимания. Но всё можно найти.</span><button className={s.textButton} onClick={() => setView('registry')}>Все решения проекта <span>{decisions.length}</span><RiArrowRightLine size={17} /></button></div>
        </> : <>
          <section className={s.intro}><div className={s.eyebrow}>ПАМЯТЬ ПРОЕКТА</div><h1>Что решили. И почему.</h1><p>Договорённости, открытые вопросы и источники — в одном месте.</p></section>
          <div className={s.search}><RiSearchLine size={19} /><input aria-label="Поиск решений" placeholder="Найти решение, тему или договорённость" value={query} onChange={e => setQuery(e.target.value)} /></div>
          <div className={s.filters}>{['Все', 'Согласовано', 'Есть расхождение', 'Нужно решение', 'В работе', 'Вне MVP'].map(item => <button key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>
          <div className={s.registry}>{visible.map(row => <button key={row.id} className={s.registryRow} onClick={() => openDetail(row)}><span><strong>{row.name}</strong><small>{row.source} · {row.time}</small></span><span className={row.state === 'Есть расхождение' ? s.disputed : s.state}>{row.state}</span><RiArrowRightLine size={17} /></button>)}{!visible.length && <p className={s.empty}>Ничего не найдено. Попробуйте другой запрос или фильтр.</p>}</div>
          <button className={s.back} onClick={() => setView('focus')}><RiArrowLeftLine size={17} /> Вернуться к главному</button>
        </>}
        <footer className={s.footer}><span>Klynt · общий контекст команды</span><button onClick={() => setShowSources(!showSources)} aria-expanded={showSources}>Что отслеживается?</button></footer>
        {showSources && <div className={s.sourceInfo}>В этом примере: Slack #product и #design, команда Deep Signal в Linear и файл MVP в Figma. Выводы относятся только к этим источникам.</div>}
      </main>
      <div className={s.toast} role="status">{notice && <><RiCheckLine size={17} />{notice}<button aria-label="Скрыть уведомление" onClick={() => setNotice('')}><RiCloseLine size={17} /></button></>}</div>
      <dialog ref={dialog} className={s.dialog} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        {detail && <div className={s.dialogBody}><button className={s.close} aria-label="Закрыть подробности" onClick={() => dialog.current?.close()}><RiCloseLine size={22} /></button><span className={s.eyebrow}>{detail.source} · {detail.state}</span><h2>{detail.name}</h2><p>{detail.detail}</p>
          <div className={s.timeline}><span className={s.eyebrow}>КАК МЫ СЮДА ПРИШЛИ</span><div><i /><span>{detail.id === 'avatar' ? 'В Linear загрузку аватара оставили вне MVP' : `В ${detail.source.split(' · ')[0]} появился контекст по теме`}<small>Предыдущее обсуждение</small></span></div><div><i /><span>{detail.id === 'avatar' ? 'Анна предложила включить её в первый релиз' : detail.detail}<small>{detail.time}</small></span></div></div>
          {!resolved.includes(detail.id) && ['avatar', 'pricing'].includes(detail.id) ? <><h3>Какую договорённость фиксируем?</h3><div className={s.resolveActions}><button className={s.primary} onClick={() => resolve(detail.id, detail.id === 'avatar' ? 'Загрузку аватара включили в MVP.' : 'Для первого релиза выбраны два тарифа.')}>{detail.id === 'avatar' ? 'Включить в MVP' : 'Два тарифа'}</button><button onClick={() => resolve(detail.id, detail.id === 'avatar' ? 'Загрузку аватара отложили до следующего релиза.' : 'Для первого релиза выбраны три тарифа.')}>{detail.id === 'avatar' ? 'Оставить после запуска' : 'Три тарифа'}</button></div><p className={s.dialogNote}>В прототипе выбор обновит главный экран и реестр. Внешние источники не изменяются.</p></> : <p className={s.dialogNote}>Запись из демонстрационного реестра. В рабочем продукте здесь будут ссылки на оригиналы и полная история.</p>}
        </div>}
      </dialog>
    </div>
  );
}
