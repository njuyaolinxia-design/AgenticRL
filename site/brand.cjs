// Keep the Pages path and the links in exported workbooks on the same origin.
const siteName = '问道 AI Infra';
const worldName = 'AI Infra 江湖';
const organizationName = 'njuyaolinxia-design';
const projectName = 'ai-infra-wendao';
const baseUrl = '/' + projectName + '/';
const url = 'https://' + organizationName + '.github.io';
const repository = 'https://github.com/' + organizationName + '/' + projectName;

module.exports = {
  siteName, worldName, organizationName, projectName, baseUrl, url, repository,
  website: url + baseUrl,
};
