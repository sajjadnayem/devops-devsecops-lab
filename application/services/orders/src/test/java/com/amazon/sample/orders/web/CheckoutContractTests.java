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

package com.amazon.sample.orders.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.File;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;

/** Checks orders against the example that checkout's own tests also use. */
@SpringBootTest
@AutoConfigureMockMvc
class CheckoutContractTests {

  @Autowired
  private MockMvc http;

  @Autowired
  private ObjectMapper json;

  private JsonNode contract;

  @BeforeEach
  void setUp() throws Exception {
    contract = json.readTree(new File("../../contracts/checkout-orders.json"));
  }

  @Test
  void acceptsWhatCheckoutSendsAndKeepsTheProducts() throws Exception {
    JsonNode created = json.readTree(
      http
        .perform(send(body()))
        .andExpect(status().isOk())
        .andReturn()
        .getResponse()
        .getContentAsString()
    );
    for (JsonNode field : contract.at("/response/requiredFields")) {
      assertThat(created.hasNonNull(field.asText())).isTrue();
    }

    // Read it back from the database, not from the first reply
    JsonNode list = json.readTree(
      http.perform(get("/orders")).andReturn().getResponse().getContentAsString()
    );
    JsonNode savedItems = null;
    for (JsonNode order : list) {
      if (order.get("id").equals(created.get("id"))) {
        savedItems = order.get("items");
      }
    }
    assertThat(savedItems).isEqualTo(body().get("items"));
  }

  @Test
  void refusesAnOrderWithoutItemsOrEmail() throws Exception {
    ObjectNode noItems = body();
    noItems.putArray("items");
    http.perform(send(noItems)).andExpect(status().isBadRequest());

    ObjectNode noEmail = body();
    ((ObjectNode) noEmail.get("shippingAddress")).remove("email");
    http.perform(send(noEmail)).andExpect(status().isBadRequest());
  }

  @Test
  void returnsTheRequestId() throws Exception {
    http
      .perform(get("/orders").header("X-Request-ID", "test-request-1"))
      .andExpect(header().string("X-Request-ID", "test-request-1"));
  }

  private ObjectNode body() {
    return contract.at("/request/body").deepCopy();
  }

  private RequestBuilder send(JsonNode body) {
    return post("/orders")
      .header(
        "Idempotency-Key",
        contract.at("/request/headers/Idempotency-Key").asText()
      )
      .contentType(MediaType.APPLICATION_JSON)
      .content(body.toString());
  }
}
