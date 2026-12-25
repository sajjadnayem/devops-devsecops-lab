FROM maven:3.9.16-eclipse-temurin-21-noble@sha256:99e61abcff91a9b1333463bd8451fb18495d6eba9250ac66a338b518f8278320 AS build
WORKDIR /src
COPY . .
RUN --mount=type=cache,target=/root/.m2,sharing=locked mvn -B -q package -Dmaven.test.skip=true

FROM eclipse-temurin:21.0.13.1_2-jre-noble@sha256:24993b031606539deb2743c4623a63285995177fcabbf8f99378a241dddab5f7
RUN apt-get update && apt-get install -y --only-upgrade login passwd && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /src/target/*-SNAPSHOT.jar app.jar
ENV PORT=8080
USER 10001
CMD ["java", "-Xmx256m", "-jar", "app.jar"]