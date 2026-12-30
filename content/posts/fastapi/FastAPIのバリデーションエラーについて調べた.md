+++
title = 'FastAPIのバリデーションエラーについて調べた'
date = '2025-10-04T00:22:58+09:00'
draft = false
tags = ["FastAPI", "Pydantic"]
description = 'ResponseValidationErrorのデバッグで詰まったのをきっかけに、FastAPIのバリデーションエラーの種類と、エラーの読み方を調べました。'
+++

## 今更ながらFastAPI入門

近々業務でFastAPIを使うことになるので、キャッチアップをしていました。

前職で少しだけ触ったことがありましたが、機械学習データを可視化するためにJSONを返す簡単なAPIを実装しただけでした。

- CRUDのRしかない
- Routerもない
- バリデーションもない

この状態で業務を迎えるのは不安なので、学習を進めています。

## `ResponseValidationError`で詰まる

FastAPIの学習ではZennで見つけたハンズオンをやりました。TODOアプリのAPIを実装するシンプルな内容です。

<https://zenn.dev/sh0nk/books/537bb028709ab9>

ハンズオンをベースに手元の環境のバージョンに読み替えて実装を進めていると、更新のエンドポイントを実装する際に次のエラーのデバッグで詰まりました。

```text
fastapi-todo-app  | fastapi.exceptions.ResponseValidationError: 1 validation errors:
fastapi-todo-app  |   {'type': 'model_attributes_type', 'loc': ('response',), 'msg': 'Input should be a valid dictionary or object to extract fields from', 'input': <coroutine object update_task at 0xffff7cd620c0>}
```

「バリデーションエラーが発生しているけど、データのどこに問題があるのか分からない...」

パッと見たときに`ResponseValidationError`の「Validation」という字面だけに反応して「バリデーションだから入力値かな」と思い、リクエストのパラメータをチェックしていました。

「何もおかしいところはないぞ？」と少し悩んだところで、エラーを見返して、リクエストではなくレスポンスだったことに気づきました。レスポンスにもバリデーションがあるということが頭から抜けていました。

非同期関数の呼び出しで`await`をつけ忘れて、コルーチンが返っていたことが原因でレスポンスのバリデーションエラーが発生していたようです。

```python
@app.put("/tasks/{task_id}", response_model=TaskModel)
async def update_task(task_id: int, task_data: TaskModel):
    return some_async_function()  # awaitのつけ忘れ
```

「エラーはちゃんと読まないとダメだな」と反省しつつ、FastAPIのバリデーションエラーについて調べてみることにしました。

## 前提

FastAPIのバージョンは`0.118.0`で確認しています。

## ドキュメントを読む

まずはFastAPIのドキュメントを読んでみました。`ResponseValidationError`について詳しい説明はなく、`RequestValidationError`について次のような説明があるだけでした。

- リクエストbodyのデータにエラーがあった場合に使用される
- `RequestValidationError`には無効なデータを含んだbodyが含まれる。実際にエラーが発生したときのデータを見ることができ、デバッグに使ったり、エラー内容をユーザーに教えたりするときに有効

クライアントに返すステータスコードは2つのエラーで次のように異なります。

- `RequestValidationError`の場合は、422エラーとエラーの内容を返す
- `ResponseValidationError`の場合は、500エラー（Internal Server Error）を返す。脆弱性になる可能性があるため、エラーの内容をユーザーには返さないように注意

この機会に、実装を見てドキュメントに説明のない部分を調べてみることにしました。

## バリデーションエラークラス

`exceptions.py`にバリデーションエラーの定義がありました。FastAPIのバリデーションエラーとして、次の4つのクラスが定義されています。

- `ValidationException`
- `RequestValidationError`
- `WebSocketRequestValidationError`
- `ResponseValidationError`

Pythonの`Exception`を含めると、次のような継承関係になっています。

```mermaid
classDiagram
    namespace Python {
        class Exception {
        }
    }

    namespace FastAPI {
        class ValidationException {
        }
        class RequestValidationError {
        }
        class WebSocketRequestValidationError {
        }
        class ResponseValidationError {
        }
    }

    Exception <|-- ValidationException
    ValidationException <|-- RequestValidationError
    ValidationException <|-- WebSocketRequestValidationError
    ValidationException <|-- ResponseValidationError
```

どのクラスもPydanticの`ValidationError`を継承していません。

### ValidationErrorの定義を詳しくみる

```python
class ValidationException(Exception):
    def __init__(self, errors: Sequence[Any]) -> None:
        self._errors = errors

    def errors(self) -> Sequence[Any]:
        return self._errors


class RequestValidationError(ValidationException):
    def __init__(self, errors: Sequence[Any], *, body: Any = None) -> None:
        super().__init__(errors)
        self.body = body


class ResponseValidationError(ValidationException):
    def __init__(self, errors: Sequence[Any], *, body: Any = None) -> None:
        super().__init__(errors)
        self.body = body

    def __str__(self) -> str:
        message = f"{len(self._errors)} validation errors:\n"
        for err in self._errors:
            message += f"  {err}\n"
        return message
```

エラーのリストとbodyを持っています。エラーの構造が`Any`型になっていて、エラーメッセージの構造や具体的な中身がわかりませんでした。もう少し詳しく知りたかったので、調べてみることにしました。

### エラーの中身

エラーの構造に関しては、ドキュメントには説明がなかったのでソースコードを読んでみました。[^1]

`fastapi/openapi/utils.py`を見ると、ValidationErrorの構造が定義されていました。

```python
validation_error_definition = {
    "title": "ValidationError",
    "type": "object",
    "properties": {
        "loc": {
            "title": "Location",
            "type": "array",
            "items": {"anyOf": [{"type": "string"}, {"type": "integer"}]},
        },
        "msg": {"title": "Message", "type": "string"},
        "type": {"title": "Error Type", "type": "string"},
    },
    "required": ["loc", "msg", "type"],
}
```

実際のエラーメッセージは次のとおりです。

```python
{
    'type': 'model_attributes_type',
    'loc': ('response',),
    'msg': 'Input should be a valid dictionary or object to extract fields from',
    'input': <coroutine object update_task at 0xffff7cd620c0>
}
```

### 各フィールドの詳細

ValidationErrorの各フィールドについて調べてみました。

#### `type`: エラーの種類

エラーの種類を示すコードです。

| type | 意味 |
| --- | --- |
| `model_attributes_type` | オブジェクトから属性を抽出できない |
| `string_type` | 文字列型が期待されているのに違う型 |
| `missing` | 必須フィールドがない |
| `bool_parsing` | 真偽値の解析に失敗 |

#### `loc`: エラーの場所

エラーが発生した場所をタプルで表します。

| loc | 意味 |
| --- | --- |
| `('response',)` | レスポンス検証でのエラー |
| `('body', 'name')` | リクエストボディの`name`フィールド |
| `('query', 'page')` | クエリパラメータの`page` |
| `('path', 'user_id')` | パスパラメータの`user_id` |

#### `msg`: エラーメッセージ

人間が読める形のエラーメッセージです。

| msg | 意味 |
| --- | --- |
| `"Input should be a valid dictionary or object to extract fields from"` | 辞書かオブジェクトが必要 |
| `"Field required"` | 必須フィールドが不足 |
| `"Input should be a valid string"` | 文字列型が必要 |

#### `input`: 実際の入力値

実際に渡された入力値が格納されます。

| input | 意味 |
| --- | --- |
| `<coroutine object update_task at 0x...>` | コルーチンオブジェクト |
| `"invalid_string"` | 不正な文字列 |
| `null` | null値 |

### 今回のエラーを読み解く

改めて、今回のエラーを各フィールドで読み解いてみます。

```python
{
    'type': 'model_attributes_type',
    'loc': ('response',),
    'msg': 'Input should be a valid dictionary or object to extract fields from',
    'input': <coroutine object update_task at 0xffff7cd620c0>
}
```

- `type`: モデルの属性を抽出できない
- `loc`: レスポンスでエラーが発生
- `msg`: 入力は、フィールドが抽出可能な辞書かオブジェクトである必要がある
- `input`: 実際に渡されたのはコルーチンオブジェクト

レスポンスとして返そうとした値がコルーチンオブジェクトだったことで、バリデーションエラーが発生していることがわかりました。

## まとめ

仕組みを調べてみると理解が深まって良かったです。FastAPI（正確にはPydantic）のバリデーションエラーは構造化されています。各フィールドの意味を押さえておくと認知的負荷が下がり、エラーが発生したときに必要な情報を素早く読み取れて、デバッグの効率が上がるように思います。

[^1]: この記事を書いた後で、実は[Pydantic側で`error`の構造が定義されている](https://pydantic.dev/docs/validation/2.5/errors/errors/)ということを知りました。
