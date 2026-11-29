import pytest
from app.features.campaigns import studio_api
from app.features.campaigns.email_ai_draft_service import validate_draft
from app.features.admin.llm_runtime_service import AdminLlmRuntimeService
from app.exceptions.service_error import ServiceError
from tests.features.campaigns.studio_test_support import assign_role, auth_header, install_auth, seed_campaign, seed_user

pytest_plugins = ('tests.features.campaigns.studio_test_support',)


def test_generation_permissions_and_disabled_service(app, monkeypatch):
    install_auth(monkeypatch)
    with studio_api.SessionLocal() as db:
        manager = seed_user(db, name='Manager')
        viewer = seed_user(db, name='Viewer')
        campaign = seed_campaign(db)
        assign_role(db, manager, campaign, 'CAMPAIGN_MANAGER')
        db.commit()
        manager_id, viewer_id, campaign_id = str(manager.id), str(viewer.id), str(campaign.id)
    calls = []
    def generate(self, db, **kwargs):
        calls.append(kwargs)
        return {'subject': 'Thank you', 'blocks': [{'type': 'text', 'content': '{{gift.items_list}}'}]}
    monkeypatch.setattr(AdminLlmRuntimeService, 'draft_json', generate)
    client = app.test_client()
    url = f'/api/v1/campaigns/{campaign_id}/communications/templates/ai-draft'
    payload = {'prompt': 'Thank sponsors', 'audience': 'SPONSOR', 'tone': 'Friendly'}
    assert client.post(url, json=payload, headers=auth_header(viewer_id, 'VOLUNTEER')).status_code == 403
    assert not calls
    response = client.post(url, json=payload, headers=auth_header(manager_id, 'VOLUNTEER'))
    assert response.status_code == 200
    result = response.get_json()
    assert result['blocks'][0]['content'] == '{{gift.items_list}}'
    assert result['blocks'][0]['id']
    assert result['warnings']
    assert 'allowed_merge_fields' in calls[0]['user_prompt']
    monkeypatch.setattr(AdminLlmRuntimeService, 'draft_json', lambda *args, **kwargs: None)
    assert client.post(url, json=payload, headers=auth_header(manager_id, 'VOLUNTEER')).status_code == 503
    assert client.post(url, json={**payload, 'prompt': ''}, headers=auth_header(manager_id, 'VOLUNTEER')).status_code == 400


@pytest.mark.parametrize('block', [
    {'type': 'image', 'content': 'x'},
    {'type': [], 'content': 'x'},
    {'type': 'text', 'content': '{{unknown.field}}'},
    {'type': 'text', 'content': '<script>alert(1)</script>'},
    {'type': 'text', 'content': '{{broken'},
    {'type': 'text', 'content': ''},
    {'type': 'text', 'content': 'x' * 6001},
])
def test_rejects_invalid_content(block):
    with pytest.raises(ServiceError) as error:
        validate_draft({'subject': 'Hello', 'blocks': [block]}, 'SPONSOR')
    assert error.value.status_code == 502


def test_gift_fields_require_sponsor_and_body():
    for subject, content, audience in [('Hello', '{{gift.items_list}}', 'VOLUNTEER'), ('{{gift.items_list}}', 'Hello', 'SPONSOR')]:
        with pytest.raises(ServiceError):
            validate_draft({'subject': subject, 'blocks': [{'type': 'text', 'content': content}]}, audience)
