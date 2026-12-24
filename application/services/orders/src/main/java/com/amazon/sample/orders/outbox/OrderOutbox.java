/*
 * Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
 * SPDX-License-Identifier: MIT-0
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify,
 * merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
 * PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

package com.amazon.sample.orders.outbox;

import com.amazon.sample.orders.entities.OrderEntity;
import com.amazon.sample.orders.entities.OrderItemEntity;
import com.amazon.sample.orders.web.RequestIdFilter;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.producer.Producer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.clients.producer.RecordMetadata;
import org.slf4j.MDC;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Tells Kafka about new orders without ever losing one.
 *
 * The event is saved in the same transaction as the order, so either both exist
 * or neither does. A relay then sends the saved events and deletes them.
 * A crash between sending and deleting sends an event twice, so readers must
 * recognise a repeated event by its ID.
 */
@Slf4j
public class OrderOutbox {

  static final int BATCH_SIZE = 100;

  private static final int SEND_SECONDS = 10;

  private final JdbcTemplate jdbc;
  private final TransactionTemplate transaction;
  private final ObjectMapper json;
  private final Producer<String, String> producer;
  private final String topic;

  private record Row(long id, String key, String payload) {}

  public OrderOutbox(
    JdbcTemplate jdbc,
    TransactionTemplate transaction,
    ObjectMapper json,
    Producer<String, String> producer,
    String topic
  ) {
    this.jdbc = jdbc;
    this.transaction = transaction;
    this.json = json;
    this.producer = producer;
    this.topic = topic;
  }

  /** Call this inside the transaction that saves the order. */
  public void add(OrderEntity order) {
    Map<String, Object> event = new LinkedHashMap<>();
    event.put("id", UUID.randomUUID().toString());
    event.put("type", "order.created");
    event.put("time", Instant.now().toString());
    event.put("requestId", MDC.get(RequestIdFilter.LOG_FIELD));
    event.put("orderId", order.getId());
    event.put(
      "total",
      order.getItems().stream().mapToLong(OrderItemEntity::getTotalCost).sum()
    );
    event.put(
      "quantity",
      order.getItems().stream().mapToLong(OrderItemEntity::getQuantity).sum()
    );
    try {
      jdbc.update(
        "insert into outbox (message_key, payload) values (?, ?)",
        order.getId(),
        json.writeValueAsString(event)
      );
    } catch (JsonProcessingException e) {
      throw new IllegalStateException("Event cannot be written as JSON", e);
    }
  }

  @Scheduled(fixedDelay = 500)
  public void relay() {
    try {
      Integer sent;
      do {
        sent = transaction.execute(status -> sendBatch());
      } while (sent != null && sent == BATCH_SIZE);
    } catch (RuntimeException e) {
      // Nothing was deleted, so the next run sends the same events
      log.warn("Events not sent, will try again: {}", e.getMessage());
    }
  }

  private int sendBatch() {
    // Skipping locked rows lets several copies of orders share the work
    List<Row> rows = jdbc.query(
      "select id, message_key, payload from outbox order by id limit " +
        BATCH_SIZE +
        " for update skip locked",
      (result, number) ->
        new Row(
          result.getLong("id"),
          result.getString("message_key"),
          result.getString("payload")
        )
    );
    if (rows.isEmpty()) {
      return 0;
    }

    List<Future<RecordMetadata>> replies = new ArrayList<>();
    for (Row row : rows) {
      replies.add(
        producer.send(new ProducerRecord<>(topic, row.key(), row.payload()))
      );
    }
    try {
      for (Future<RecordMetadata> reply : replies) {
        reply.get(SEND_SECONDS, TimeUnit.SECONDS);
      }
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new IllegalStateException("interrupted", e);
    } catch (Exception e) {
      throw new IllegalStateException("Kafka did not accept the events", e);
    }

    jdbc.batchUpdate(
      "delete from outbox where id = ?",
      rows.stream().map(row -> new Object[] { row.id() }).toList()
    );
    log.info("Sent {} events to Kafka", rows.size());
    return rows.size();
  }
}
