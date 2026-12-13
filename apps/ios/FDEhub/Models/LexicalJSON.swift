import Foundation

enum LexicalJSONValue: Encodable {
    case string(String), integer(Int), object([String: LexicalJSONValue]), array([LexicalJSONValue]), null

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let value): try container.encode(value)
        case .integer(let value): try container.encode(value)
        case .object(let value): try container.encode(value)
        case .array(let value): try container.encode(value)
        case .null: try container.encodeNil()
        }
    }
}

struct LexicalDocumentBuilder {
    static func body(text: String, blockType: String, language: String = "text") -> LexicalJSONValue {
        let textNode: LexicalJSONValue = .object([
            "type": .string("text"), "version": .integer(1), "text": .string(text),
            "detail": .integer(0), "format": .integer(0), "mode": .string("normal"), "style": .string("")
        ])
        let paragraph: LexicalJSONValue = .object([
            "type": .string("paragraph"), "version": .integer(1), "direction": .string("ltr"),
            "format": .string(""), "indent": .integer(0), "children": .array([textNode])
        ])
        let content: LexicalJSONValue
        switch blockType {
        case "heading":
            content = .object([
                "type": .string("heading"), "version": .integer(1), "tag": .string("h2"),
                "direction": .string("ltr"), "format": .string(""), "indent": .integer(0),
                "children": .array([textNode])
            ])
        case "quote":
            content = .object([
                "type": .string("quote"), "version": .integer(1), "children": .array([paragraph])
            ])
        case "list":
            let item: LexicalJSONValue = .object([
                "type": .string("listitem"), "version": .integer(1), "value": .integer(1),
                "children": .array([paragraph])
            ])
            content = .object([
                "type": .string("list"), "version": .integer(1), "listType": .string("bullet"),
                "start": .integer(1), "children": .array([item])
            ])
        case "code":
            let code: LexicalJSONValue = .object([
                "type": .string("code"), "version": .integer(1), "language": .string(language),
                "children": .array([.object([
                    "type": .string("code-highlight"), "version": .integer(1), "text": .string(text)
                ])])
            ])
            content = code
        default:
            content = paragraph
        }
        return .object(["root": .object([
            "type": .string("root"), "version": .integer(1), "direction": .string("ltr"),
            "format": .string(""), "indent": .integer(0), "children": .array([content])
        ])])
    }
}
