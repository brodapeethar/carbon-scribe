#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::{Address as _, Ledger as _}, Address, BytesN, Env, String};

fn setup_test(env: &Env) -> (TaxAttributeContractClient<'_>, Address, Address) {
    let contract_id = env.register_contract(None, TaxAttributeContract);
    let client = TaxAttributeContractClient::new(env, &contract_id);

    let admin = Address::generate(env);
    let issuer = Address::generate(env);

    client.init(&admin);

    env.mock_all_auths();
    client.add_issuer(&issuer);

    (client, admin, issuer)
}

#[test]
#[should_panic(expected = "Attribute has already expired")]
fn test_attach_expired_attribute_fails() {
    let env = Env::default();
    let (client, _, issuer) = setup_test(&env);

    // Set ledger timestamp to 1000
    env.ledger().set_timestamp(1000);

    let definition = AttributeDefinition {
        tag_id: String::from_str(&env, "tag-expired"),
        jurisdiction: String::from_str(&env, "US"),
        regulation_code: String::from_str(&env, "REG-100"),
        eligibility_criteria_hash: BytesN::from_array(&env, &[1; 32]),
        valid_from: 100,
        valid_until: 999, // expired (1000 > 999)
    };

    client.attach_tax_attribute(&issuer, &1, &definition);
}

#[test]
fn test_attach_valid_attribute_succeeds() {
    let env = Env::default();
    let (client, _, issuer) = setup_test(&env);

    // Set ledger timestamp to 1000
    env.ledger().set_timestamp(1000);

    let definition = AttributeDefinition {
        tag_id: String::from_str(&env, "tag-valid"),
        jurisdiction: String::from_str(&env, "US"),
        regulation_code: String::from_str(&env, "REG-100"),
        eligibility_criteria_hash: BytesN::from_array(&env, &[1; 32]),
        valid_from: 500,
        valid_until: 1500, // valid (1000 <= 1500)
    };

    client.attach_tax_attribute(&issuer, &1, &definition);

    // Verify it is attached and active
    let attributes = client.get_attributes_for_token(&1);
    assert_eq!(attributes.len(), 1);
    assert_eq!(attributes.get(0).unwrap().tag_id, definition.tag_id);
}

#[test]
fn test_attach_future_valid_attribute_succeeds() {
    let env = Env::default();
    let (client, _, issuer) = setup_test(&env);

    // Set ledger timestamp to 1000
    env.ledger().set_timestamp(1000);

    let definition = AttributeDefinition {
        tag_id: String::from_str(&env, "tag-future"),
        jurisdiction: String::from_str(&env, "US"),
        regulation_code: String::from_str(&env, "REG-100"),
        eligibility_criteria_hash: BytesN::from_array(&env, &[1; 32]),
        valid_from: 1200, // starts in the future
        valid_until: 2000, // valid (1000 <= 2000)
    };

    client.attach_tax_attribute(&issuer, &1, &definition);

    // At timestamp 1000, it is not yet active (1000 < valid_from)
    let attributes = client.get_attributes_for_token(&1);
    assert_eq!(attributes.len(), 0);

    // Advance ledger timestamp to 1250 (now active)
    env.ledger().set_timestamp(1250);
    let attributes_active = client.get_attributes_for_token(&1);
    assert_eq!(attributes_active.len(), 1);
    assert_eq!(attributes_active.get(0).unwrap().tag_id, definition.tag_id);
}

#[test]
fn test_attach_boundary_timestamp_succeeds() {
    let env = Env::default();
    let (client, _, issuer) = setup_test(&env);

    // Set ledger timestamp to 1000
    env.ledger().set_timestamp(1000);

    let definition = AttributeDefinition {
        tag_id: String::from_str(&env, "tag-boundary"),
        jurisdiction: String::from_str(&env, "US"),
        regulation_code: String::from_str(&env, "REG-100"),
        eligibility_criteria_hash: BytesN::from_array(&env, &[1; 32]),
        valid_from: 500,
        valid_until: 1000, // boundary condition: current_timestamp == valid_until
    };

    client.attach_tax_attribute(&issuer, &1, &definition);

    // It should succeed and be active since 1000 <= 1000
    let attributes = client.get_attributes_for_token(&1);
    assert_eq!(attributes.len(), 1);
    assert_eq!(attributes.get(0).unwrap().tag_id, definition.tag_id);
}
