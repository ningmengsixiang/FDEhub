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
