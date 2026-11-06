import ast
import asyncio
import math
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session, sessionmaker

from app.knowledge.service import search_documents


class CalculatorInput(BaseModel):
    expression: str = Field(min_length=1, max_length=200)

    @field_validator("expression")
    @classmethod
    def trim_expression(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Expression cannot be empty")
        return value


class TimeInput(BaseModel):
    timezone: str = Field(min_length=1, max_length=80)

    @field_validator("timezone")
    @classmethod
    def trim_timezone(cls, value: str) -> str:
        if "\x00" in value:
            raise ValueError("Time zone cannot contain NUL characters")
        normalized = value.strip()
        if not normalized:
            raise ValueError("Time zone cannot be empty")
        return normalized


class SearchInput(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    limit: int = Field(default=5, ge=1, le=10)

    @field_validator("query")
    @classmethod
    def trim_query(cls, value: str) -> str:
        if "\x00" in value:
            raise ValueError("Search query cannot contain NUL characters")
        value = value.strip()
        if not value:
            raise ValueError("Search query cannot be empty")
        return value


@dataclass
class ToolContext:
    user_id: str
    timezone: str
    db_session_factory: sessionmaker[Session]


def _calculate(expression: str) -> float | int:
    if len(expression) > 200:
        raise ValueError("Expression is too long")
    try:
        root = ast.parse(expression, mode="eval").body
    except SyntaxError as exc:
        raise ValueError("Enter a valid arithmetic expression") from exc
    nodes = list(ast.walk(root))
    if len(nodes) > 60:
        raise ValueError("Expression is too complex")

    def visit(node: ast.AST) -> float | int:
        if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
            value = node.value
            if abs(value) > 1e100:
                raise ValueError("Number is too large")
            return value
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            value = visit(node.operand)
            return value if isinstance(node.op, ast.UAdd) else -value
        if isinstance(node, ast.BinOp):
            left, right = visit(node.left), visit(node.right)
            operations: dict[type[ast.operator], Callable[[float | int, float | int], float | int]] = {
                ast.Add: lambda a, b: a + b,
                ast.Sub: lambda a, b: a - b,
                ast.Mult: lambda a, b: a * b,
                ast.Div: lambda a, b: a / b,
                ast.FloorDiv: lambda a, b: a // b,
                ast.Mod: lambda a, b: a % b,
                ast.Pow: lambda a, b: a**b,
            }
            operation = operations.get(type(node.op))
            if operation is None:
                raise ValueError("Only basic arithmetic is supported")
            if isinstance(node.op, ast.Pow) and abs(right) > 12:
                raise ValueError("Exponent must be between -12 and 12")
            result = operation(left, right)
            if isinstance(result, complex) or abs(result) > 1e100 or not math.isfinite(float(result)):
                raise ValueError("Result is too large")
            return result
        raise ValueError("Only numbers and basic arithmetic operators are supported")

    try:
        return visit(root)
    except ZeroDivisionError as exc:
        raise ValueError("Division by zero is not allowed") from exc


def calculate(payload: CalculatorInput, _context: ToolContext) -> dict:
    return {"expression": payload.expression, "result": _calculate(payload.expression)}


def current_time(payload: TimeInput, _context: ToolContext) -> dict:
    try:
        zone = ZoneInfo(payload.timezone)
    except ZoneInfoNotFoundError as exc:
        raise ValueError("Use a valid IANA time zone, such as Asia/Kolkata") from exc
    value = datetime.now(UTC).astimezone(zone)
    return {"timezone": payload.timezone, "iso_time": value.isoformat(), "display": value.strftime("%A, %d %B %Y at %H:%M:%S %Z")}


def document_search(payload: SearchInput, context: ToolContext) -> dict:
    with context.db_session_factory() as db:
        results = search_documents(db, context.user_id, payload.query, payload.limit)
    return {"query": payload.query, "results": results}


@dataclass(frozen=True)
class ToolDefinition:
    name: str
    description: str
    schema: type[BaseModel]
    handler: Callable[[BaseModel, ToolContext], dict]


class ToolRegistry:
    def __init__(self) -> None:
        entries = [
            ToolDefinition("calculator", "Evaluate basic arithmetic without executing code.", CalculatorInput, calculate),
            ToolDefinition("current_time", "Get the current time in an IANA time zone.", TimeInput, current_time),
            ToolDefinition("document_search", "Search this account's uploaded text and Markdown documents.", SearchInput, document_search),
        ]
        self._tools = {entry.name: entry for entry in entries}

    @property
    def names(self) -> list[str]:
        return sorted(self._tools)

    def describe(self) -> list[dict]:
        return [
            {"name": tool.name, "description": tool.description, "input_schema": tool.schema.model_json_schema()}
            for tool in self._tools.values()
        ]

    async def execute(self, name: str, raw_input: dict, context: ToolContext) -> dict:
        definition = self._tools.get(name)
        if definition is None:
            raise KeyError("Tool is not available")
        payload = definition.schema.model_validate(raw_input)
        return await asyncio.wait_for(asyncio.to_thread(definition.handler, payload, context), timeout=3.0)


tool_registry = ToolRegistry()

