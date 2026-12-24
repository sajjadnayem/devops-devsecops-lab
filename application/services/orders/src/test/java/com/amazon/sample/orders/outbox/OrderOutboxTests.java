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

import static org.assertj.core.api.Assertions.assertThat;

import com.amazon.sample.orders.entities.OrderEntity;
import com.amazon.sample.orders.entities.OrderItemEntity;
import com.amazon.sample.orders.entities.ShippingAddressEntity;
import com.amazon.sample.orders.services.OrderService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.apache.kafka.clients.producer.MockProducer;
import org.apache.kafka.common.KafkaException;
import org.apache.kafka.common.serialization.StringSerializer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

// No broker address, so the real producer and the timer stay off
@SpringBootTest
class OrderOutboxTests {

  @TestConfiguration
  static class Config {

    @Bean
    MockProducer<String, String> producer() {
      return new MockProducer<>(
        true,
        null,
        new StringSerializer(),
        new StringSerializer()
      );
    }

    @Bean
    OrderOutbox outbox(
      JdbcTemplate jdbc,
      TransactionTemplate transaction,
      ObjectMapper json,
      MockProducer<String, String> producer
    ) {
      return new OrderOutbox(jdbc, transaction, json, producer, "orders");
    }
  }

  @Autowired
  private OrderService service;

  @Autowired
  private OrderOutbox outbox;

  @Autowired
  private MockProducer<String, String> producer;

  @Autowired
  private JdbcTemplate jdbc;

  @Autowired
  private ObjectMapper json;

  @BeforeEach
  void setUp() {
    jdbc.update("delete from outbox");
    producer.clear();
    producer.sendException = null;
  }

  @Test
  void aNewOrderBecomesOneEvent() throws Exception {
    OrderEntity order = service.create(order("key-1"));
    service.create(order("key-1"));
    assertThat(waiting()).isEqualTo(1);

    outbox.relay();

    assertThat(waiting()).isZero();
    assertThat(producer.history()).hasSize(1);
    assertThat(producer.history().get(0).key()).isEqualTo(order.getId());
    JsonNode event = json.readTree(producer.history().get(0).value());
    assertThat(event.get("type").asText()).isEqualTo("order.created");
    assertThat(event.get("orderId").asText()).isEqualTo(order.getId());
    assertThat(event.get("total").asInt()).isEqualTo(300);
  }

  @Test
  void eventsWaitWhileKafkaIsDown() {
    producer.sendException = new KafkaException("down");
    service.create(order("key-2"));

    outbox.relay();
    assertThat(waiting()).isEqualTo(1);

    producer.sendException = null;
    outbox.relay();
    assertThat(waiting()).isZero();
  }

  @Test
  void anOrderThatIsNotSavedLeavesNoEvent() {
    OrderEntity broken = order("key-3");
    broken.getShippingAddress().setEmail(null);

    assertThat(
      org.assertj.core.api.Assertions.catchThrowable(() -> service.create(broken)
      )
    ).isNotNull();
    assertThat(waiting()).isZero();
  }

  private Integer waiting() {
    return jdbc.queryForObject("select count(*) from outbox", Integer.class);
  }

  private OrderEntity order(String key) {
    OrderEntity order = new OrderEntity(
      List.of(
        new OrderItemEntity("p1", 1, 100, 100),
        new OrderItemEntity("p2", 2, 100, 200)
      ),
      new ShippingAddressEntity(
        "Alice",
        "Lee",
        "alice@example.com",
        "1 Main St",
        "",
        "Dhaka",
        "1000",
        "DH"
      )
    );
    order.setIdempotencyKey("outbox-" + key);
    return order;
  }
}
