import Foundation

struct APIEnvelope<Value: Decodable>: Decodable {
    let data: Value
}

struct APIErrorEnvelope: Decodable {
    struct Detail: Decodable {
        let code: String
        let message: String
    }
    let error: Detail
}

struct AuthPayload: Decodable {
    struct User: Decodable {
        let displayName: String?
        let jobTitle: String?
    }
    let accessToken: String
    let tokenType: String
    let expiresAt: String?
    let user: User
}

struct CourseListPayload: Decodable {
    let items: [Course]
}

struct Course: Decodable, Identifiable {
    let id: Int
    let title: String
    let summary: String?
    let instructorName: String?
    let level: String?
    let durationMinutes: Int?
    let isFree: Bool?
}

struct CourseDetailPayload: Decodable {
    let course: CourseDetailInfo
    let enrolled: Bool
    let sections: [CourseSection]
    let lessons: [CourseLesson]
}

struct CourseDetailInfo: Decodable {
    let id: Int
    let title: String
    let summary: String?
    let instructorName: String?
    let level: String?
    let durationMinutes: Int?
    let isFree: Bool?
}

struct CourseSection: Decodable, Identifiable {
    let id: Int
    let title: String
    let description: String?
    let sortOrder: Int?
}

struct CourseLesson: Decodable, Identifiable {
    let id: Int
    let sectionId: Int?
    let title: String
    let summary: String?
    let lessonType: String
    let durationSeconds: Double?
    let isPreview: Bool
    let videoAsset: JSONValue?
    let articleBody: JSONValue?
    let externalUrl: String?
}

struct EnrollmentPayload: Decodable {
    let enrollmentId: Int?
    let courseId: Int
    let status: String
    let alreadyEnrolled: Bool
}

struct MyCoursesPayload: Decodable {
    let items: [MyCourse]
}

struct MyCourse: Decodable, Identifiable {
    struct CourseInfo: Decodable {
        let id: Int
        let title: String
        let slug: String
        let summary: String?
        let instructorName: String
        let level: String
        let durationMinutes: Int
        let coverImageUrl: String?
    }

    let enrollmentId: Int
    let status: String
    let enrolledAt: String
    let completedAt: String?
    let lastViewedAt: String?
    let course: CourseInfo
    let totalLessons: Int
    let completedLessons: Int
    let progressPercent: Int

    var id: Int { enrollmentId }
}

struct LessonProgress: Decodable {
    let positionSeconds: Double
    let durationSeconds: Double
    let progressPercent: Double
    let completedAt: String?
    let lastViewedAt: String?
    let courseCompleted: Bool?
}

indirect enum JSONValue: Decodable {
    case object([String: JSONValue])
    case array([JSONValue])
    case string(String)
    case number(Double)
    case bool(Bool)
    case null

    init(from decoder: Decoder) throws {
        let single = try decoder.singleValueContainer()
        if (try? single.decodeNil()) == true {
            self = .null
        } else if let value = try? single.decode(Bool.self) {
            self = .bool(value)
        } else if let value = try? single.decode(String.self) {
            self = .string(value)
        } else if let value = try? single.decode(Double.self) {
            self = .number(value)
        } else if let values = try? decoder.container(keyedBy: DynamicCodingKey.self) {
            var object: [String: JSONValue] = [:]
            for key in values.allKeys {
                object[key.stringValue] = try values.decode(JSONValue.self, forKey: key)
            }
            self = .object(object)
        } else if var values = try? decoder.unkeyedContainer() {
            var array: [JSONValue] = []
            while !values.isAtEnd {
                array.append(try values.decode(JSONValue.self))
            }
            self = .array(array)
        } else {
            throw DecodingError.dataCorruptedError(in: single, debugDescription: "Unsupported JSON value.")
        }
    }

    var stringValue: String? {
        if case .string(let value) = self { return value }
        return nil
    }

    var plainText: String {
        switch self {
        case .string(let value):
            return value
        case .array(let values):
            return values.map(\.plainText).joined(separator: "\n")
        case .object(let object):
            let ownText = object["text"]?.stringValue ?? ""
            let childrenText = object["children"]?.plainText ?? object["root"]?.plainText ?? ""
            return ownText + childrenText
        default:
            return ""
        }
    }

    func string(for key: String) -> String? {
        guard case .object(let object) = self else { return nil }
        return object[key]?.stringValue
    }
}

private struct DynamicCodingKey: CodingKey {
    let stringValue: String
    let intValue: Int?

    init?(stringValue: String) {
        self.stringValue = stringValue
        self.intValue = nil
    }

    init?(intValue: Int) {
        self.stringValue = String(intValue)
        self.intValue = intValue
    }
}

struct CommunityFeedPayload: Decodable {
    let items: [CommunityPost]
}

struct CommunityPost: Decodable, Identifiable {
    struct Author: Decodable {
        let displayName: String?
        let jobTitle: String?
    }
    let id: Int
    let title: String
    let summary: String?
    let topic: String?
    let author: Author?
}


struct AccountActionPayload: Decodable {
    let accepted: Bool?
    let message: String?
}

struct EmailVerificationPayload: Decodable {
    let verified: Bool
}

struct RegistrationRequest: Encodable {
    let email: String
    let password: String
    let displayName: String
    let acceptedTerms: Bool
}

struct EmailRequest: Encodable { let email: String }
struct TokenRequest: Encodable { let token: String }
struct PasswordResetRequest: Encodable {
    let token: String
    let password: String
}

struct CommunityPostDetail: Decodable {
    struct Author: Decodable {
        let id: Int?
        let displayName: String?
        let jobTitle: String?
    }
    let id: Int
    let slug: String?
    let postType: String
    let title: String
    let topic: String?
    let summary: String?
    let body: JSONValue?
    let author: Author
    let status: String
    let publishedAt: String?
}

struct CommunityLikeState: Decodable {
    let postId: Int
    let liked: Bool
    let likeCount: Int
}
struct CommunityLikeMutation: Decodable {
    let liked: Bool
    let likeCount: Int
}
struct CommunityCommentsPayload: Decodable { let items: [CommunityComment] }
struct CommunityComment: Decodable, Identifiable {
    struct Member: Decodable {
        let id: Int?
        let displayName: String?
        let jobTitle: String?
    }
    let id: Int
    let body: String
    let createdAt: String
    let status: String?
    let member: Member
}
struct CommunityCommentMutation: Decodable {
    let id: Int
    let status: String
    let createdAt: String?
    let message: String?
}
struct DeletePayload: Decodable { let deleted: Bool? }
struct ReportPayload: Decodable {
    let id: Int?
    let submitted: Bool
    let alreadySubmitted: Bool?
}
struct FollowPayload: Decodable {
    let following: Bool
    let followerCount: Int?
    let followingCount: Int?
}
struct CommentRequest: Encodable { let body: String }
struct ReportRequest: Encodable {
    let targetType: String
    let targetId: String
    let reason: String
    let description: String?
}


struct MemberProfile: Decodable {
    let id: Int
    let email: String
    let displayName: String
    let jobTitle: String?
    let bio: String?
    let focusAreas: [String]?
    let createdAt: String?
}

struct MemberProfileMutation: Decodable {
    let id: Int
    let displayName: String
    let jobTitle: String?
    let bio: String?
    let focusAreas: [String]?
}

struct MemberProfileUpdateRequest: Encodable {
    let displayName: String
    let jobTitle: String
    let bio: String
    let focusAreas: [String]
}

struct MemberContentItem: Decodable, Identifiable {
    let id: Int
    let targetType: String
    let targetId: String
    let title: String
    let summary: String?
    let slug: String?
    let href: String?
    let savedAt: String?
    let viewedAt: String?
}

struct MemberContentListPayload: Decodable {
    let items: [MemberContentItem]
    let total: Int?
    let bookmarked: Bool?
}

struct MemberFollow: Decodable, Identifiable {
    let id: Int
    let displayName: String
    let jobTitle: String?
    let bio: String?
    let followedAt: String?
}

struct MemberFollowListPayload: Decodable {
    let type: String?
    let items: [MemberFollow]
    let total: Int?
}

struct MemberBookmarkMutation: Decodable {
    let id: Int?
    let saved: Bool?
    let deleted: Bool?
    let alreadySaved: Bool?
}
struct MemberContentTargetRequest: Encodable {
    let targetType: String
    let targetId: String
}

struct MemberCommunitySubmissionsPayload: Decodable {
    let items: [MemberCommunitySubmission]
}

struct MemberCommunitySubmission: Decodable, Identifiable {
    let id: Int
    let postType: String
    let title: String
    let topic: String
    let summary: String
    let status: String
    let moderationNote: String?
    let createdAt: String
}

struct EditableCommunityPost: Decodable {
    let id: Int
    let postType: String
    let title: String
    let topic: String
    let summary: String
    let body: JSONValue?
    let bodyText: String
    let status: String
    let moderationNote: String?
}

struct CommunityPostSubmissionResult: Decodable {
    let id: Int
    let slug: String?
    let status: String
    let message: String?
}

struct CommunityPostSubmissionInput: Encodable {
    let postType: String
    let title: String
    let topic: String
    let summary: String
    let body: CommunityPostBody
}

struct CommunityPostBody: Encodable {
    let root: LexicalJSONValue
    init(blocks: [LexicalDraftBlock]) {
        let document = LexicalDocumentBuilder.body(blocks: blocks)
        if case .object(let fields) = document { root = fields["root"] ?? .object([:]) }
        else { root = .object([:]) }
    }
    init(document: JSONValue) {
        if case .object(let fields) = document, let originalRoot = fields["root"] {
            root = LexicalJSONValue.preserving(originalRoot)
        } else {
            let fallback = LexicalDocumentBuilder.body(text: document.plainText, blockType: "paragraph")
            if case .object(let fields) = fallback { root = fields["root"] ?? .object([:]) }
            else { root = .object([:]) }
        }
    }
    init(text: String, blockType: String = "paragraph") {
        let document = LexicalDocumentBuilder.body(text: text, blockType: blockType)
        if case .object(let fields) = document {
            root = fields["root"] ?? .object([:])
        } else {
            root = .object([:])
        }
    }
}
struct CommunityPostRoot: Encodable {
    let type = "root"
    let children: [CommunityPostParagraph]
    let direction = "ltr"
    let format = ""
    let indent = 0
    let version = 1
    init(text: String) { children = [CommunityPostParagraph(text: text)] }
}
struct CommunityPostParagraph: Encodable {
    let type = "paragraph"
    let children: [CommunityPostTextNode]
    let direction = "ltr"
    let format = ""
    let indent = 0
    let version = 1
    init(text: String) { children = [CommunityPostTextNode(text: text)] }
}
struct CommunityPostTextNode: Encodable {
    let type = "text"
    let text: String
    let detail = 0
    let format = 0
    let mode = "normal"
    let style = ""
    let version = 1
}
