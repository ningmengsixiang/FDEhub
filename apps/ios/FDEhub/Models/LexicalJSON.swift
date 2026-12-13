import Foundation

enum LexicalJSONValue: Encodable {
    case string(String), integer(Int), decimal(Double), boolean(Bool), object([String: LexicalJSONValue]), array([LexicalJSONValue]), null

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let value): try container.encode(value)
        case .integer(let value): try container.encode(value)
        case .decimal(let value): try container.encode(value)
        case .boolean(let value): try container.encode(value)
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


extension LexicalJSONValue {
    static func preserving(_ value: JSONValue) -> LexicalJSONValue {
        switch value {
        case .object(let fields):
            return .object(fields.mapValues { preserving($0) })
        case .array(let values):
            return .array(values.map { preserving($0) })
        case .string(let value):
            return .string(value)
        case .number(let value):
            return .decimal(value)
        case .bool(let value):
            return .boolean(value)
        case .null:
            return .null
        }
    }
}


struct LexicalDraftBlock: Identifiable {
    let id: UUID
    var type: String
    var text: String

    init(id: UUID = UUID(), type: String = "paragraph", text: String = "") {
        self.id = id
        self.type = type
        self.text = text
    }
}

extension LexicalDocumentBuilder {
    static func body(blocks: [LexicalDraftBlock]) -> LexicalJSONValue {
        let nodes = blocks.map { block -> LexicalJSONValue in
            let textNode: LexicalJSONValue = .object([
                "type": .string("text"), "version": .integer(1), "text": .string(block.text),
                "detail": .integer(0), "format": .integer(0), "mode": .string("normal"), "style": .string("")
            ])
            let paragraph: LexicalJSONValue = .object([
                "type": .string("paragraph"), "version": .integer(1), "direction": .string("ltr"),
                "format": .string(""), "indent": .integer(0), "children": .array([textNode])
            ])
            switch block.type {
            case "heading":
                return .object(["type": .string("heading"), "version": .integer(1), "tag": .string("h2"),
                    "direction": .string("ltr"), "format": .string(""), "indent": .integer(0), "children": .array([textNode])])
            case "quote":
                return .object(["type": .string("quote"), "version": .integer(1), "children": .array([paragraph])])
            case "list":
                let item: LexicalJSONValue = .object(["type": .string("listitem"), "version": .integer(1),
                    "value": .integer(1), "children": .array([paragraph])])
                return .object(["type": .string("list"), "version": .integer(1), "listType": .string("bullet"),
                    "start": .integer(1), "children": .array([item])])
            case "code":
                let code: LexicalJSONValue = .object(["type": .string("code"), "version": .integer(1),
                    "language": .string("text"), "children": .array([.object([
                        "type": .string("code-highlight"), "version": .integer(1), "text": .string(block.text)
                    ])])])
                return code
            default:
                return paragraph
            }
        }
        return .object(["root": .object(["type": .string("root"), "version": .integer(1),
            "direction": .string("ltr"), "format": .string(""), "indent": .integer(0), "children": .array(nodes)])])
    }
}
