// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "P3iOS",
    platforms: [
        .iOS(.v16),
        .macOS(.v13)
    ],
    products: [
        .library(name: "P3iOS", targets: ["P3iOS"])
    ],
    targets: [
        .target(
            name: "P3iOS",
            path: "Sources/P3iOS",
            exclude: []
        ),
        .testTarget(
            name: "P3iOSTests",
            dependencies: ["P3iOS"],
            path: "Tests/P3iOSTests"
        )
    ]
)
