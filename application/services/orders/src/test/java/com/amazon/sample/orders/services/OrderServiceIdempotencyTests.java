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

package com.amazon.sample.orders.services;

import static org.assertj.core.api.Assertions.assertThat;

import com.amazon.sample.orders.entities.OrderEntity;
import com.amazon.sample.orders.entities.OrderItemEntity;
import com.amazon.sample.orders.entities.ShippingAddressEntity;
import com.amazon.sample.orders.repositories.OrderRepository;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class OrderServiceIdempotencyTests {

  @Autowired
  private OrderService service;

  @Autowired
  private OrderRepository repository;

  @BeforeEach
  void setUp() {
    repository.deleteAll();
  }

  @Test
  void sameKeyReturnsTheFirstOrder() {
    String first = service.create(order("key-1")).getId();
    String second = service.create(order("key-1")).getId();

    assertThat(second).isEqualTo(first);
    assertThat(repository.count()).isEqualTo(1);
  }

  @Test
  void differentKeysCreateDifferentOrders() {
    service.create(order("key-1"));
    service.create(order("key-2"));

    assertThat(repository.count()).isEqualTo(2);
  }

  @Test
  void ordersWithoutAKeyAreAlwaysSaved() {
    service.create(order(null));
    service.create(order(null));

    assertThat(repository.count()).isEqualTo(2);
  }

  @Test
  void repeatsAtTheSameMomentCreateOneOrder() throws Exception {
    int repeats = 8;
    ExecutorService pool = Executors.newFixedThreadPool(repeats);
    CountDownLatch start = new CountDownLatch(1);
    try {
      List<Future<String>> replies = new ArrayList<>();
      for (int i = 0; i < repeats; i++) {
        replies.add(
          pool.submit(() -> {
            start.await();
            return service.create(order("key-1")).getId();
          })
        );
      }
      start.countDown();

      Set<String> ids = new HashSet<>();
      for (Future<String> reply : replies) {
        ids.add(reply.get(30, TimeUnit.SECONDS));
      }

      assertThat(ids).hasSize(1);
      assertThat(repository.count()).isEqualTo(1);
    } finally {
      pool.shutdownNow();
    }
  }

  private OrderEntity order(String key) {
    OrderEntity order = new OrderEntity(
      List.of(new OrderItemEntity("p1", 1, 100, 100)),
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
    order.setIdempotencyKey(key);
    return order;
  }
}
