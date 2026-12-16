#!/usr/bin/env python3
"""«Розслідування тижня»: щоранку публікує в Telegram-групі пост, опитування
і питання для обговорення. Запускається з GitHub Actions за розкладом.

Режими (аргумент або змінна MODE):
  post  — опублікувати сьогоднішній день серіалу (за розкладом);
  test  — надіслати в групу перевірочне повідомлення.

Секрет TG_BOT_TOKEN — токен бота від @BotFather (зберігається в GitHub Secrets).
TG_CHAT_ID — необов'язково: якщо не задано, бот сам знаходить групу,
куди його додали адміністратором, і запам'ятовує її в state.json.
"""
import datetime as dt
import json
import os
import sys
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
CONFIG = json.loads((HERE / "config.json").read_text("utf-8"))
QUEST = json.loads((HERE / "quest.json").read_text("utf-8"))
STATE_FILE = HERE / "state.json"
TZ = ZoneInfo("Europe/Kyiv")
API = os.environ.get("TG_API_BASE", "https://api.telegram.org")
TOKEN = os.environ.get("TG_BOT_TOKEN", "").strip()
BLANK = "📊 Найчастіше група обирала: ___"


def log(*a):
    print(*a, flush=True)


def tg(method, **params):
    req = urllib.request.Request(
        f"{API}/bot{TOKEN}/{method}",
        data=json.dumps(params).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        data = json.loads(e.read().decode("utf-8") or "{}")
    if not data.get("ok"):
        raise RuntimeError(f"Telegram {method}: {data.get('description', data)}")
    return data["result"]


def load_state():
    if STATE_FILE.exists():
        return json.loads(STATE_FILE.read_text("utf-8"))
    return {}


def save_state(state):
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", "utf-8")


def where(state):
    """chat_id і, якщо група з гілками, номер гілки (topic_id у config.json)."""
    p = {"chat_id": find_chat(state)}
    if CONFIG.get("topic_id"):
        p["message_thread_id"] = int(CONFIG["topic_id"])
    return p


def find_chat(state):
    """Група: зі змінної TG_CHAT_ID, зі state.json або з останніх оновлень бота."""
    cid = os.environ.get("TG_CHAT_ID", "").strip() or CONFIG.get("chat_id") or state.get("chat_id")
    if cid:
        return cid
    for upd in reversed(tg("getUpdates", allowed_updates=["my_chat_member", "message"])):
        ev = upd.get("my_chat_member") or upd.get("message") or {}
        chat = ev.get("chat", {})
        if chat.get("type") in ("group", "supergroup", "channel"):
            state["chat_id"] = chat["id"]
            state["chat_title"] = chat.get("title", "")
            log("Знайдено групу:", chat.get("title"))
            return chat["id"]
    raise RuntimeError(
        "Не знайшла групу. Додайте бота в групу адміністратором і запустіть перевірку ще раз протягом доби."
    )


def results_line(poll):
    total = poll.get("total_voter_count", 0)
    if not total:
        return None
    best = max(poll["options"], key=lambda o: o["voter_count"])
    pct = round(best["voter_count"] * 100 / total)
    return f"📊 Найчастіше група обирала: «{best['text']}» — {pct}% голосів"


def fill_results(text, line):
    if line:
        return text.replace(BLANK, line)
    return text.replace(BLANK + "\n\n", "").replace(BLANK, "")


def kyiv_now():
    fake = os.environ.get("QUEST_NOW")  # лише для перевірки
    return dt.datetime.fromisoformat(fake).replace(tzinfo=TZ) if fake else dt.datetime.now(TZ)


def today_index(now):
    start = dt.date.fromisoformat(CONFIG["start_date"])
    return (now.date() - start).days + 1


def do_post(state, force=False):
    now = kyiv_now()
    day = today_index(now)
    days = QUEST["days"]
    if not 1 <= day <= len(days):
        log(f"Сьогодні день {day}: серіал не йде (старт {CONFIG['start_date']}). Нічого не публікую.")
        return False
    if not force and now.hour < CONFIG.get("post_hour", 9):
        log(f"Ще рано ({now:%H:%M} за Києвом). Публікація о {CONFIG.get('post_hour', 9)}:00 або пізніше.")
        return False
    key = f"{CONFIG['start_date']}#{day}"
    if state.get("last_posted") == key:
        log(f"День {day} уже опубліковано.")
        return False

    at = where(state)
    chat = at["chat_id"]
    d = days[day - 1]

    line = None
    prev = state.get("poll_message_id")
    if prev and state.get("poll_day") != day - 1:
        try:  # день пропущено: закриваємо старе опитування, але його результат не підходить
            tg("stopPoll", chat_id=chat, message_id=prev)
        except RuntimeError:
            pass
        prev = None
    if prev:
        try:
            line = results_line(tg("stopPoll", chat_id=chat, message_id=prev))
        except RuntimeError as e:
            log("Не вдалося закрити вчорашнє опитування:", e)

    text = fill_results(d["post"], line)
    if day == len(days) and CONFIG.get("final_link"):
        text = text.replace(QUEST.get("default_final_link", "\0"), CONFIG["final_link"])
    tg("sendMessage", **at, text=text)

    reply_to = None
    state["poll_message_id"] = None
    if d.get("poll"):
        msg = tg(
            "sendPoll",
            **at,
            question=d["poll"]["question"],
            options=[{"text": o} for o in d["poll"]["options"]],
            is_anonymous=True,
            allows_multiple_answers=False,
        )
        state["poll_message_id"] = reply_to = msg["message_id"]
        state["poll_day"] = day

    params = {**at, "text": d["ask"]}
    if reply_to:
        params["reply_parameters"] = {"message_id": reply_to, "allow_sending_without_reply": True}
    tg("sendMessage", **params)

    state["last_posted"] = key
    state["last_posted_at"] = now.isoformat(timespec="minutes")
    log(f"Опубліковано день {day}: {d['title']}")
    return True


def do_test(state):
    at = where(state)
    start = dt.date.fromisoformat(CONFIG["start_date"])
    tg(
        "sendMessage",
        **at,
        text=(
            "✅ Бот підключений до групи.\n"
            f"«Розслідування тижня» стартує {start:%d.%m.%Y} о {CONFIG.get('post_hour', 9)}:00 за Києвом."
        ),
    )
    log("Перевірочне повідомлення надіслано.")


def main():
    if not TOKEN:
        sys.exit("Немає токена бота: додайте секрет TG_BOT_TOKEN у налаштуваннях репозиторію.")
    mode = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("MODE", "post")).strip()
    state = load_state()
    try:
        if mode == "test":
            do_test(state)
        else:
            do_post(state, force=(mode == "post-now"))
    finally:
        save_state(state)


if __name__ == "__main__":
    main()
