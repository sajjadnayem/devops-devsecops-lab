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

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.Producer;
import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.transaction.support.TransactionTemplate;

/** Active only when RETAIL_ORDERS_KAFKA_BROKERS is set. */
@Configuration
@EnableScheduling
@ConditionalOnExpression("!'${retail.orders.kafka.brokers:}'.isBlank()")
@Slf4j
public class OutboxConfig {

  @Bean(destroyMethod = "close")
  public Producer<String, String> outboxProducer(
    @Value("${retail.orders.kafka.brokers}") String brokers
  ) {
    log.info("Sending order events to Kafka: {}", brokers);
    return new KafkaProducer<>(
      Map.of(
        ProducerConfig.BOOTSTRAP_SERVERS_CONFIG,
        brokers,
        // Wait until every in-sync copy has the event
        ProducerConfig.ACKS_CONFIG,
        "all",
        // The relay tries again by itself, so give up quickly
        ProducerConfig.MAX_BLOCK_MS_CONFIG,
        3000,
        ProducerConfig.REQUEST_TIMEOUT_MS_CONFIG,
        3000,
        ProducerConfig.DELIVERY_TIMEOUT_MS_CONFIG,
        5000
      ),
      new StringSerializer(),
      new StringSerializer()
    );
  }

  @Bean
  public OrderOutbox orderOutbox(
    JdbcTemplate jdbc,
    TransactionTemplate transaction,
    ObjectMapper json,
    Producer<String, String> producer,
    @Value("${retail.orders.kafka.topic}") String topic
  ) {
    return new OrderOutbox(jdbc, transaction, json, producer, topic);
  }
}
