#!/usr/bin/env python3
"""Conversation AI prototype.

A local, text-only conversational assistant with:
- conversation context
- typo suggestions/correction notifications
- local JSON memory and knowledge
- slash commands
- arithmetic evaluation with a restricted AST
- simple logic-puzzle answers and reasoning prompts
- Python assistance through safe educational templates
- feedback ratings

This is a rule/knowledge-based prototype, not a large language model.
"""
from __future__ import annotations

import ast
import difflib
import json
import math
import operator
import os
import re
import textwrap
import time
from dataclasses import dataclass, asdict
from datetime import datetime
from pathlib import Path
from typing import Any, Callable, Optional

APP_NAME = "Conversation AI"
APP_VERSION = "0.1.0"
DATA_DIR = Path.home() / ".conversation_ai"
MEMORY_FILE = DATA_DIR / "memory.json"
KNOWLEDGE_FILE = DATA_DIR / "knowledge.json"
HISTORY_FILE = DATA_DIR / "history.json"

# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------

@dataclass
class Message:
    role: str
    text: str
    timestamp: str

    @classmethod
    def create(cls, role: str, text: str) -> "Message":
        return cls(role, text, datetime.now().isoformat(timespec="seconds"))


@dataclass
class Rating:
    score: int
    comment: str
    timestamp: str


# ---------------------------------------------------------------------------
# JSON persistence
# ---------------------------------------------------------------------------

class JSONStore:
    """Small JSON persistence helper with defaults and error recovery."""

    def __init__(self, path: Path, default_factory: Callable[[], Any]):
        self.path = path
        self.default_factory = default_factory
        self.path.parent.mkdir(parents=True, exist_ok=True)

    def load(self) -> Any:
        if not self.path.exists():
            return self.default_factory()
        try:
            with self.path.open("r", encoding="utf-8") as f:
                return json.load(f)
        except (OSError, json.JSONDecodeError):
            backup = self.path.with_suffix(self.path.suffix + ".corrupt")
            try:
                self.path.replace(backup)
            except OSError:
                pass
            return self.default_factory()

    def save(self, value: Any) -> None:
        temp = self.path.with_suffix(self.path.suffix + ".tmp")
        with temp.open("w", encoding="utf-8") as f:
            json.dump(value, f, indent=2, ensure_ascii=False)
        temp.replace(self.path)


class Memory:
    """Persistent user notes and key/value facts."""

    def __init__(self):
        self.store = JSONStore(MEMORY_FILE, lambda: {"facts": {}, "notes": []})
        self.data = self.store.load()
        self.data.setdefault("facts", {})
        self.data.setdefault("notes", [])

    def remember(self, key: str, value: str) -> None:
        self.data["facts"][key.strip()] = value.strip()
        self.save()

    def recall(self, key: str) -> Optional[str]:
        return self.data["facts"].get(key.strip())

    def add_note(self, note: str) -> None:
        self.data["notes"].append({"text": note, "created": datetime.now().isoformat()})
        self.save()

    def forget(self, key: str) -> bool:
        if key in self.data["facts"]:
            del self.data["facts"][key]
            self.save()
            return True
        return False

    def list_facts(self) -> list[tuple[str, str]]:
        return sorted(self.data["facts"].items())

    def save(self) -> None:
        self.store.save(self.data)


class KnowledgeBase:
    """Simple expandable knowledge store."""


    DEFAULTS = {
        "facts": {
            "earth": "Earth is the third planet from the Sun.",
            "sun": "The Sun is a star at the center of our solar system.",
            "moon": "The Moon is Earth's natural satellite.",
            "jupiter": "Jupiter is the largest planet in the solar system.",
            "mars": "Mars is the fourth planet from the Sun.",
            "water": "Water is made of hydrogen and oxygen: H2O.",
            "photosynthesis": "Photosynthesis lets plants use light energy to make sugars from carbon dioxide and water.",
            "gravity": "Gravity is an attraction associated with mass and energy.",
            "python": "Python is a programming language known for readable syntax.",
            "chess": "Chess is a strategy board game played by two players.",
            "logic": "Logic studies valid reasoning and the relationships between statements.",
            "prime number": "A prime number is an integer greater than 1 with exactly two positive divisors: 1 and itself.",
            "ocean": "The ocean covers most of Earth's surface and contains many ecosystems.",
            "light": "Light is electromagnetic radiation visible to the human eye.",
            "sound": "Sound is a vibration that travels through a medium as a wave.",
            "computer": "A computer processes information according to instructions.",
            "algorithm": "An algorithm is a defined sequence of steps for solving a problem.",
            "database": "A database stores organized information for retrieval and use.",
            "memory": "In computing, memory stores data that a system can use.",
            "context": "Conversation context is information from earlier messages that helps interpret a new message.",
        },
        "proper_nouns": {
            "albert einstein": "Albert Einstein was a physicist known for contributions to relativity.",
            "isaac newton": "Isaac Newton was a mathematician and physicist who developed laws of motion and gravitation.",
            "ada lovelace": "Ada Lovelace is often recognized for early work on computing concepts.",
            "python": "Python is a programming language.",
            "earth": "Earth is our home planet.",
        },
        "technical_terms": {
            "json": "JSON is a text format commonly used to store and exchange structured data.",
            "ast": "An abstract syntax tree represents the structure of source code.",
            "recursion": "Recursion is when a function or process refers to itself as part of solving a problem.",
            "variable": "A variable is a named value or storage location used by a program.",
            "function": "A function is a reusable block of code that performs a task.",
            "loop": "A loop repeats instructions according to a condition or sequence.",
        },
    }

    def __init__(self):
        self.store = JSONStore(KNOWLEDGE_FILE, lambda: self.DEFAULTS)
        self.data = self.store.load()
        for section in self.DEFAULTS:
            self.data.setdefault(section, {})

    def lookup(self, term: str) -> Optional[str]:
        term = term.strip().lower()
        for section in ("proper_nouns", "technical_terms", "facts"):
            if term in self.data.get(section, {}):
                return self.data[section][term]
        # Try a substring match, but only when there is one clear match.
        matches = []
        for section in self.data.values():
            if not isinstance(section, dict):
                continue
            for key, value in section.items():
                if term and (term in key or key in term):
                    matches.append(value)
        return matches[0] if len(matches) == 1 else None

    def add(self, section: str, term: str, definition: str) -> bool:
        if section not in self.data:
            return False
        self.data[section][term.strip().lower()] = definition.strip()
        self.store.save(self.data)
        return True

    def terms(self) -> list[str]:
        all_terms = []
        for section in self.data.values():
            if isinstance(section, dict):
                all_terms.extend(section.keys())
        return sorted(set(all_terms))


# ---------------------------------------------------------------------------
# Typo correction
# ---------------------------------------------------------------------------

class SpellingHelper:
    """Conservative typo detector. It does not rewrite names or every token."""

    COMMON_WORDS = set("""a an and are as at be because been before being but by can could did do does doing down each few for from get got had has have he her here him his how i if in into is it its just like may me might more most my no not of on one or our out over people please said same she so some than that the their them then there these they this to too up us was we were what when where which who why will with would you your yes hello hi hey thanks thank today yesterday tomorrow""".split())
    COMMON_TYPO = {
        "teh": "the", "thier": "their", "recieve": "receive", "beleive": "believe",
        "definately": "definitely", "seperate": "separate", "occured": "occurred",
        "adress": "address", "wierd": "weird", "puzzel": "puzzle", "puzzles": "puzzles",
        "becuase": "because", "dont": "don't", "doesnt": "doesn't", "cant": "can't",
        "wont": "won't", "isnt": "isn't", "im": "I'm", "ive": "I've", "youre": "you're",
        "thats": "that's", "whats": "what's", "wheres": "where's", "couldnt": "couldn't",
        "wouldnt": "wouldn't", "shouldnt": "shouldn't", "alot": "a lot", "wich": "which",
        "whta": "what", "waht": "what", "hte": "the", "thsi": "this", "ths": "this",
        "solv": "solve", "tehse": "these", "freind": "friend", "frend": "friend",
        "liek": "like", "gud": "good", "thn": "then", "woudl": "would", "becasue": "because",
    }

    def __init__(self, vocabulary: Callable[[], list[str]]):
        self.vocabulary = vocabulary

    def correct(self, text: str) -> tuple[str, list[tuple[str, str]]]:
        changes = []
        tokens = re.findall(r"\b[\w']+\b|[^\w']+", text)
        out = []
        vocab = set(self.vocabulary()) | self.COMMON_WORDS
        for token in tokens:
            if not re.fullmatch(r"[A-Za-z']+", token):
                out.append(token)
                continue
            low = token.lower()
            replacement = self.COMMON_TYPO.get(low)
            if replacement is None and len(low) >= 4 and low not in vocab:
                candidates = difflib.get_close_matches(low, vocab, n=1, cutoff=0.84)
                if candidates:
                    candidate = candidates[0]
                    # Avoid correcting a token to a different word if it is common.
                    if low not in self.COMMON_WORDS:
                        replacement = candidate
            if replacement:
                if token.isupper():
                    replacement = replacement.upper()
                elif token[:1].isupper():
                    replacement = replacement.capitalize()
                out.append(replacement)
                changes.append((token, replacement))
            else:
                out.append(token)
        corrected = "".join(out)
        return corrected, changes


# ---------------------------------------------------------------------------
# Safe arithmetic
# ---------------------------------------------------------------------------

class SafeMath:
    OPERATORS = {
        ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
        ast.Div: operator.truediv, ast.FloorDiv: operator.floordiv,
        ast.Mod: operator.mod, ast.Pow: operator.pow,
    }
    UNARY = {ast.UAdd: operator.pos, ast.USub: operator.neg}

    @classmethod
    def evaluate(cls, expression: str) -> float | int:
        expression = expression.replace("×", "*").replace("÷", "/").replace("^", "**")
        tree = ast.parse(expression, mode="eval")
        return cls._node(tree.body)

    @classmethod
    def _node(cls, node: ast.AST) -> float | int:
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value
        if isinstance(node, ast.BinOp) and type(node.op) in cls.OPERATORS:
            left, right = cls._node(node.left), cls._node(node.right)
            if isinstance(node.op, ast.Pow) and abs(right) > 12:
                raise ValueError("Exponent is too large for this calculator.")
            return cls.OPERATORS[type(node.op)](left, right)
        if isinstance(node, ast.UnaryOp) and type(node.op) in cls.UNARY:
            return cls.UNARY[type(node.op)](cls._node(node.operand))
        raise ValueError("Only basic arithmetic is supported.")


# ---------------------------------------------------------------------------
# Logic puzzle knowledge and responses
# ---------------------------------------------------------------------------

class PuzzleHelper:
    PUZZLES = {
        "three switches": (
            "Classic answer: turn Switch A on for a while, then turn it off. Turn Switch B on and enter the room once. "
            "If the bulb is on, B controls it. If it is off but warm, A controls it. If it is off and cold, C controls it. "
            "This assumes the bulb gets warm and that you can safely check its temperature."
        ),
        "two guards": (
            "A common version has one guard who always tells the truth and one who always lies. "
            "Ask either guard what the other guard would say about the correct door, then choose the opposite. "
            "The exact solution depends on the puzzle's wording and assumptions."
        ),
        "river crossing": (
            "River-crossing puzzles are solved by tracking which combinations are allowed on each bank and "
            "which items cannot be left together. Share the exact puzzle so I can model its states."
        ),
    }

    def answer(self, text: str) -> Optional[str]:
        low = text.lower()
        for name, answer in self.PUZZLES.items():
            if name in low:
                return answer
        if any(w in low for w in ("logic puzzle", "riddle", "puzzle")):
            return "I can help solve it. Please give me the puzzle's exact wording and rules so I don't assume missing details."
        return None


# ---------------------------------------------------------------------------
# Context and intent
# ---------------------------------------------------------------------------

class Context:
    def __init__(self, limit: int = 14):
        self.limit = limit
        self.messages: list[Message] = []
        self.last_topic = ""
        self.last_question = ""

    def add(self, role: str, text: str) -> None:
        self.messages.append(Message.create(role, text))
        self.messages = self.messages[-self.limit:]

    def recent(self) -> list[Message]:
        return self.messages[-self.limit:]

    def previous_user(self) -> Optional[str]:
        for message in reversed(self.messages):
            if message.role == "user":
                return message.text
        return None

    def previous_assistant(self) -> Optional[str]:
        for message in reversed(self.messages):
            if message.role == "assistant":
                return message.text
        return None

    def summary(self) -> str:
        lines = []
        for m in self.recent():
            lines.append(f"{m.role.title()}: {m.text}")
        return "\n".join(lines)


class Intent:
    """Small intent recognizer using transparent phrase matching."""
    def classify(self, text: str) -> str:
        low = text.lower().strip()
        if not low:
            return "empty"
        if any(x in low for x in ("what is", "define", "explain", "tell me about", "who is", "what are")):
            return "knowledge"
        if any(x in low for x in ("solve", "calculate", "what is ")) and re.search(r"\d", low):
            return "math"
        if any(x in low for x in ("puzzle", "riddle", "logic")):
            return "puzzle"
        if any(x in low for x in ("python", "code", "program", "script")):
            return "coding"
        if any(x in low for x in ("hello", "hi", "hey", "good morning", "good evening")):
            return "greeting"
        if any(x in low for x in ("how are you", "how're you")):
            return "wellbeing"
        if any(x in low for x in ("thank", "thanks")):
            return "thanks"
        if any(x in low for x in ("why", "how", "tell me more", "what about", "that", "it")):
            return "followup"
        return "chat"


# ---------------------------------------------------------------------------
# Slash command system
# ---------------------------------------------------------------------------

class Commands:
    def __init__(self, ai: "ConversationAI"):
        self.ai = ai
        self.registry: dict[str, Callable[[list[str]], str]] = {
            "/": self.show_help,
            "/help": self.show_help,
            "/about": self.about,
            "/history": self.history,
            "/memory": self.memory,
            "/remember": self.remember,
            "/forget": self.forget,
            "/teach": self.teach,
            "/knowledge": self.knowledge,
            "/clear": self.clear,
            "/rate": self.rate,
            "/save": self.save,
            "/quit": self.quit,
            "/exit": self.quit,
        }

    def run(self, raw: str) -> Optional[str]:
        if not raw.startswith("/"):
            return None
        parts = raw.split()
        command = parts[0].lower()
        handler = self.registry.get(command)
        if handler is None:
            return "Unknown command. Type / or /help to see available commands."
        try:
            return handler(parts[1:])
        except Exception as exc:
            return f"Command error: {exc}"

    def show_help(self, args: list[str]) -> str:
        return textwrap.dedent("""\
        Commands:
          / or /help       Show commands
          /about           Show program information
          /history         Show recent conversation
          /memory          Show saved facts
          /remember K=V    Save a fact to local memory
          /forget KEY     Remove a saved fact
          /teach TERM=DEF Add knowledge to the database
          /knowledge      List knowledge terms
          /clear          Clear the current conversation context
          /rate 1-10      Rate the assistant
          /save           Save local files now
          /quit           Exit
        """).strip()

    def about(self, args: list[str]) -> str:
        return f"{APP_NAME} {APP_VERSION}\nA local conversational prototype with context, spelling help, memory, and knowledge lookup."

    def history(self, args: list[str]) -> str:
        if not self.ai.context.messages:
            return "The conversation history is empty."
        return "\n".join(f"{m.role.title()}: {m.text}" for m in self.ai.context.recent())

    def memory(self, args: list[str]) -> str:
        facts = self.ai.memory.list_facts()
        if not facts:
            return "No saved facts yet. Use /remember key=value."
        return "Saved facts:\n" + "\n".join(f"- {k}: {v}" for k, v in facts)

    def remember(self, args: list[str]) -> str:
        joined = " ".join(args)
        if "=" not in joined:
            return "Usage: /remember key=value"
        key, value = joined.split("=", 1)
        self.ai.memory.remember(key, value)
        return f"Saved locally: {key.strip()} = {value.strip()}"

    def forget(self, args: list[str]) -> str:
        if not args:
            return "Usage: /forget key"
        key = " ".join(args)
        return "Removed." if self.ai.memory.forget(key) else "I couldn't find that saved key."

    def teach(self, args: list[str]) -> str:
        joined = " ".join(args)
        if "=" not in joined:
            return "Usage: /teach term=definition"
        term, definition = joined.split("=", 1)
        if not term.strip() or not definition.strip():
            return "Both a term and definition are required."
        self.ai.knowledge.add("facts", term, definition)
        return f"Added '{term.strip()}' to the local knowledge database."

    def knowledge(self, args: list[str]) -> str:
        terms = self.ai.knowledge.terms()
        return "Knowledge terms:\n" + "\n".join(f"- {t}" for t in terms) if terms else "No knowledge terms."

    def clear(self, args: list[str]) -> str:
        self.ai.context.messages.clear()
        self.ai.context.last_topic = ""
        self.ai.context.last_question = ""
        return "Current conversation context cleared. Saved memory was not changed."

    def rate(self, args: list[str]) -> str:
        if not args:
            return "Usage: /rate 1-10 [optional comment]"
        try:
            score = int(args[0])
        except ValueError:
            return "Rating must be a whole number from 1 to 10."
        if not 1 <= score <= 10:
            return "Rating must be from 1 to 10."
        comment = " ".join(args[1:])
        self.ai.ratings.append(Rating(score, comment, datetime.now().isoformat()))
        self.ai.rating_store.save([asdict(r) for r in self.ai.ratings])
        return "Thanks! Your rating was saved locally."

    def save(self, args: list[str]) -> str:
        self.ai.save_all()
        return "Saved memory, knowledge, conversation history, and ratings."

    def quit(self, args: list[str]) -> str:
        self.ai.running = False
        return "Goodbye!"


# ---------------------------------------------------------------------------
# Response engine
# ---------------------------------------------------------------------------

class ConversationAI:
    def __init__(self):
        self.memory = Memory()
        self.knowledge = KnowledgeBase()
        self.context = Context()
        self.intent = Intent()
        self.spelling = SpellingHelper(self.knowledge.terms)
        self.puzzles = PuzzleHelper()
        self.history_store = JSONStore(HISTORY_FILE, lambda: [])
        self.rating_store = JSONStore(DATA_DIR / "ratings.json", lambda: [])
        self.ratings = [Rating(**r) for r in self.rating_store.load()]
        self.commands = Commands(self)
        self.input_count = 0
        self.running = True

    def save_all(self) -> None:
        self.memory.save()
        self.knowledge.store.save(self.knowledge.data)
        self.history_store.save([asdict(m) for m in self.context.messages])
        self.rating_store.save([asdict(r) for r in self.ratings])

    def _math_from_text(self, text: str) -> Optional[str]:
        # Direct arithmetic expression only; natural-language multiplication is handled separately.
        candidates = re.findall(r"(?<!\w)(?:\d+(?:\.\d+)?\s*(?:[+\-*/%^×÷]|\b(?:times|multiplied by|divided by|plus|minus)\b)\s*\d+(?:\.\d+)?)(?!\w)", text, flags=re.I)
        if not candidates:
            return None
        expr = candidates[0]
        normalized = expr.lower().replace("times", "*").replace("multiplied by", "*").replace("divided by", "/").replace("plus", "+").replace("minus", "-")
        try:
            answer = SafeMath.evaluate(normalized)
            return f"{expr} = {answer}"
        except Exception:
            return "I recognized a math expression, but couldn't safely evaluate it."

    def _knowledge_response(self, text: str) -> Optional[str]:
        low = text.lower().strip()
        for prefix in ("what is ", "what's ", "define ", "tell me about ", "who is ", "what are ", "explain "):
            if low.startswith(prefix):
                term = low[len(prefix):].strip(" ?.!\t")
                result = self.knowledge.lookup(term)
                if result:
                    return result
                saved = self.memory.recall(term)
                if saved:
                    return saved
                return f"I don't have a stored definition for '{term}' yet. You can add one with /teach {term}=definition."
        # Try a short phrase match against the knowledge database.
        result = self.knowledge.lookup(low)
        return result

    def _followup_response(self, text: str) -> Optional[str]:
        low = text.lower().strip()
        previous = self.context.previous_assistant()
        prev_user = self.context.previous_user()
        if not previous and not prev_user:
            return "I need a little more conversation context. What would you like to discuss?"
        if low in {"why?", "why", "how?", "how", "tell me more", "more", "explain", "explain more"}:
            topic = prev_user or "the previous answer"
            if low.startswith("why"):
                return f"You're asking why the previous answer about '{topic}' is true. I don't have enough stored detail to expand reliably, but I can examine the topic if you specify what part you mean."
            return f"You're asking for more information about '{topic}'. Tell me which part you'd like expanded, or I can try a knowledge lookup."
        if low.startswith("what about "):
            term = low[len("what about "):].strip(" ?.")
            result = self.knowledge.lookup(term)
            if result:
                return result
            return f"I understand this is a follow-up about '{term}', but I don't have a stored fact for it yet."
        return None

    def _coding_response(self, text: str) -> str:
        low = text.lower()
        if "hello world" in low or "print" in low:
            return "Here's a basic Python example:\n\n```python\nprint('Hello, world!')\n```\nThis prints a message to the screen."
        if "list" in low:
            return "Python lists store multiple values:\n\n```python\nitems = ['apple', 'banana', 'orange']\nfor item in items:\n    print(item)\n```"
        return "I can help with Python. Describe the program you want, or ask for an example of a specific concept."

    def respond(self, raw_text: str) -> str:
        raw_text = raw_text.strip()
        self.input_count += 1
        if not raw_text:
            return "Please type something."
        if raw_text.startswith("/"):
            command_result = self.commands.run(raw_text)
            self.context.add("user", raw_text)
            self.context.add("assistant", command_result or "")
            return command_result or ""

        corrected, changes = self.spelling.correct(raw_text)
        self.context.add("user", raw_text)
        intent = self.intent.classify(corrected)
        response = self._dispatch(corrected, intent)
        if changes:
            correction_note = "Spelling correction: " + ", ".join(f"'{a}' → '{b}'" for a, b in changes)
            response = correction_note + "\n\n" + response
        self.context.add("assistant", response)
        return response

    def _dispatch(self, text: str, intent: str) -> str:
        low = text.lower().strip()
        # Greeting and simple conversation
        if intent == "greeting":
            return "Hello! What would you like to talk about?"
        if intent == "wellbeing":
            return "I'm ready to help! How are you doing?"
        if intent == "thanks":
            return "You're welcome!"
        # Check math first, before general knowledge.
        math_answer = self._math_from_text(text)
        if math_answer:
            return math_answer
        # Puzzle handling
        puzzle_answer = self.puzzles.answer(text)
        if puzzle_answer:
            return puzzle_answer
        # Coding support
        if intent == "coding":
            return self._coding_response(text)
        # Knowledge questions
        if intent == "knowledge":
            answer = self._knowledge_response(text)
            if answer:
                return answer
        # Follow-up handling
        followup = self._followup_response(text)
        if followup:
            return followup
        # Local memory facts can be queried in ordinary language.
        for key, value in self.memory.list_facts():
            if key.lower() in low:
                return f"I remember that {key}: {value}"
        # Small conversational responses
        if "your name" in low:
            return f"I'm {APP_NAME}."
        if "smart" in low or "intelligent" in low:
            return "My capabilities depend on the code and information available to me."
        if "improve" in low:
            return "You can improve me by adding knowledge, testing responses, and expanding my conversation system."
        if "what can you do" in low or "capabilities" in low:
            return "I can chat, use recent context, correct some spelling mistakes, answer stored knowledge questions, calculate basic arithmetic, help with Python, and use local memory. Type / for commands."
        return "I understand your message, but I don't have a reliable stored answer yet. You can teach me with /teach term=definition, or tell me more."

    def run(self) -> None:
        print(f"{APP_NAME} {APP_VERSION}")
        print("Text conversation prototype. Type / for commands or /quit to exit.")
        print("Memory and knowledge are saved locally in your home folder.\n")
        while self.running:
            try:
                user_text = input("You: ")
            except (EOFError, KeyboardInterrupt):
                print("\nExiting...")
                break
            response = self.respond(user_text)
            if response:
                print(f"\n{APP_NAME}: {response}\n")
        self.save_all()



# ---------------------------------------------------------------------------
# Lightweight regression checks (run with: python conversation_ai.py --test)
# ---------------------------------------------------------------------------

def run_tests() -> int:
    tests = []
    tests.append((SafeMath.evaluate("99 * 99") == 9801, "safe arithmetic"))
    helper = SpellingHelper(lambda: ["puzzle", "solve", "this", "the", "their"])
    corrected, edits = helper.correct("Can u solv ths puzzel?")
    tests.append(("solve" in corrected and "this" in corrected and "puzzle" in corrected and bool(edits), "spelling correction"))
    kb = KnowledgeBase()
    tests.append((kb.lookup("jupiter") is not None, "knowledge lookup"))
    puzzle = PuzzleHelper().answer("How do I solve the three switches puzzle?")
    tests.append((puzzle is not None and "warm" in puzzle, "puzzle helper"))
    for ok, name in tests:
        print(("PASS" if ok else "FAIL") + " - " + name)
    return 0 if all(ok for ok, _ in tests) else 1


if __name__ == "__main__":
    import sys
    if "--test" in sys.argv:
        raise SystemExit(run_tests())
    ConversationAI().run()
